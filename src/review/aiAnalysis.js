// Helpers that turn the AI's plain-text answer about a photo into pieces the review form can use.
// The service asks the model for a fixed shape: a "Looks like:" line, then headings ending in ":" with "- " list items
// under them (see service/dishAnalysis.js). That lets the page pull the answer apart instead of pasting one big block.

// Returns { dish, findings, questions }, or null when the answer doesn't have that shape (such as "this isn't food"),
// in which case the page just shows the text.
//   dish: what the photo looks like, such as "fried chicken sandwich" or "a menu"
//   findings: [{ title, items }] sections worth telling other diners, like "Where gluten could hide"
//   questions: the "Ask your server" items, which help at the table but not someone reading the review later
export function parseAnalysis(text) {
  let dish = '';
  const sections = [];
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    const looksLike = line.match(/^looks like:\s*(.+)$/i);
    const listItem = line.match(/^[-•*]\s*(.+)$/);
    if (looksLike) {
      dish = withoutFinalPeriod(looksLike[1]);
    } else if (listItem && sections.length > 0) {
      sections.at(-1).items.push(withoutFinalPeriod(listItem[1]));
    } else if (line.endsWith(':')) {
      sections.push({ title: line.slice(0, -1), items: [] });
    }
  }

  const filled = sections.filter((section) => section.items.length > 0);
  const isQuestions = (section) => /ask your server/i.test(section.title);
  const findings = filled.filter((section) => !isQuestions(section));
  if (findings.length === 0) {
    return null;
  }
  return { dish, findings, questions: filled.filter(isQuestions).flatMap((section) => section.items) };
}

// Each finding's checkbox key is "<section index>-<item index>". This returns every key, so they all start checked.
export function allFindingKeys(parsed) {
  return parsed.findings.flatMap((section, s) => section.items.map((_, i) => `${s}-${i}`));
}

// Writes the checked findings as one short paragraph in the reviewer's voice, such as
// "From my photo: fried chicken sandwich. Watch out for: breading on the chicken; fries from a shared fryer."
// Returns '' when nothing is checked.
export function buildImportText(parsed, checkedKeys) {
  const sentences = parsed.findings
    .map((section, s) => {
      const items = section.items.filter((_, i) => checkedKeys.has(`${s}-${i}`));
      return items.length > 0 ? `${importLabel(section.title)}: ${items.map(lowerFirst).join('; ')}.` : '';
    })
    .filter(Boolean);
  if (sentences.length === 0) {
    return '';
  }
  // "a menu" isn't worth saying, since the reader can see the photo
  const intro = parsed.dish && !/\bmenu\b/i.test(parsed.dish) ? `From my photo: ${lowerFirst(parsed.dish)}.` : '';
  return [intro, ...sentences].filter(Boolean).join(' ');
}

// Puts the imported paragraph into the comments. If the last import is still there word for word, it is replaced,
// so importing twice never adds a second copy. If the reviewer has edited it, their version is kept and the new one is added after it.
export function mergeIntoComments(comments, lastImport, nextImport) {
  if (lastImport && comments.includes(lastImport)) {
    // A function as the replacement keeps any "$" in the text from being read as a special pattern
    return comments.replace(lastImport, () => nextImport);
  }
  const existing = comments.trimEnd();
  return existing ? `${existing}\n\n${nextImport}` : nextImport;
}

// Which kitchen practice questions the answer touches on, so the form can point the reviewer to them.
// The form never answers them: only the diner knows what the kitchen actually said.
const flagRules = [
  // fry, fried, fries, fryer
  { field: 'fryer', pattern: /\bfr(y|ied|ies|yer)/i },
  { field: 'grill', pattern: /grill|griddle|flat[- ]?top|toast/i },
  { field: 'prep', pattern: /cross[- ]?(contact|contaminat)|prep|shared (surface|board|utensil|knife|knives|pan|tongs)|cutting board/i },
  // Only an actual menu counts. A gluten-free bun says nothing about whether there's a gluten-free menu.
  { field: 'menu', pattern: /(gluten[- ]free|allergen|separate) menu/i },
];

export function kitchenFlags(parsed) {
  const text = [...parsed.findings.flatMap((section) => section.items), ...parsed.questions].join('\n');
  const flags = new Set(flagRules.filter(({ pattern }) => pattern.test(text)).map(({ field }) => field));
  // A photo of a menu is a natural prompt to say whether there's a gluten-free one
  if (/\bmenu\b/i.test(parsed.dish)) {
    flags.add('menu');
  }
  return flags;
}

// "Where gluten could hide" reads oddly in a review, so it becomes "Watch out for". Other headings are kept.
function importLabel(title) {
  return /gluten could hide/i.test(title) ? 'Watch out for' : title;
}

function withoutFinalPeriod(text) {
  return text.trim().replace(/\.$/, '');
}

// Lowercases the first letter so a list item reads as part of a sentence, but leaves acronyms like "BBQ" alone
function lowerFirst(text) {
  return /^[A-Z][A-Z]/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1);
}
