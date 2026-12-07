import React from 'react';
import { maxCommentLength } from '../data/reviewStore';
import { allFindingKeys, buildImportText, mergeIntoComments } from './aiAnalysis';

const flagLabels = { fryer: 'fryer', grill: 'grill', prep: 'prep area', menu: 'gluten-free menu' };

// The "Ask AI about this dish" box under the photo picker.
//   analysis: { status: 'idle' | 'analyzing' | 'done' | 'error', text }
//   parsed: the answer split up by parseAnalysis, or null if it couldn't be
//   flags: the kitchen questions the answer touches on, such as Set { 'fryer' }
//   onShowFlag(field): moves the reviewer to one of those questions
export function AiPanel({ analysis, parsed, flags, onAsk, comments, onCommentsChange, onShowFlag }) {
  // Which findings are checked. Everything starts checked each time a new answer arrives.
  const [checked, setChecked] = React.useState(new Set());
  React.useEffect(() => {
    setChecked(new Set(parsed ? allFindingKeys(parsed) : []));
  }, [parsed]);

  // The exact text of the last import, so importing again can replace it instead of adding a second copy
  const [lastImport, setLastImport] = React.useState('');
  const [message, setMessage] = React.useState(null);

  const importText = parsed ? buildImportText(parsed, checked) : '';
  const imported = lastImport !== '' && comments.includes(lastImport);
  const upToDate = imported && importText === lastImport;

  function toggle(key) {
    setMessage(null);
    setChecked((previous) => {
      const next = new Set(previous);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }

  function importIntoComments() {
    const merged = mergeIntoComments(comments, lastImport, importText);
    if (merged.length > maxCommentLength) {
      setMessage({ error: true, text: `That would make your comments ${merged.length} characters, over the ${maxCommentLength} limit. Untick a few items or shorten your comments first.` });
      return;
    }
    onCommentsChange(merged);
    setLastImport(importText);
    setMessage({ error: false, text: imported ? 'Updated in your comments.' : 'Added to your comments. Edit the wording there however you like.' });
  }

  const busy = analysis.status === 'analyzing';
  const flagList = [...flags];

  return (
    <div className="ai-panel">
      <div className="ai-panel-header">
        <button type="button" className="btn btn-ai" onClick={onAsk} disabled={busy}>
          {busy ? 'AI is looking...' : analysis.status === 'idle' ? '✨ Ask AI about this dish' : '✨ Ask again'}
        </button>
        <span className="form-text">Spots where gluten could hide and what to ask your server.</span>
      </div>

      {analysis.status === 'error' && (
        <p className="text-danger mb-0" role="alert">
          {analysis.text}
        </p>
      )}

      {/* While the answer streams in, and for answers that don't split apart (like "this isn't food"), show the text as written.
          aria-live reads it aloud as it arrives for screen reader users. */}
      {(busy || (analysis.status === 'done' && !parsed)) && (
        <div className={`ai-answer${busy ? ' ai-typing' : ''}`} aria-live="polite">
          {analysis.text}
        </div>
      )}

      {analysis.status === 'done' && parsed && (
        <>
          <div className="ai-answer ai-structured">
            {parsed.dish && (
              <p className="ai-dish">
                <span className="ai-section-title">Looks like:</span> {parsed.dish}
              </p>
            )}

            {parsed.findings.map((section, s) => (
              <div key={section.title} role="group" aria-labelledby={`ai-section-${s}`}>
                <p className="ai-section-title" id={`ai-section-${s}`}>
                  {section.title}
                </p>
                {section.items.map((item, i) => {
                  const key = `${s}-${i}`;
                  return (
                    <div className="form-check ai-finding" key={key}>
                      <input className="form-check-input" type="checkbox" id={`ai-finding-${key}`} checked={checked.has(key)} onChange={() => toggle(key)} />
                      <label className="form-check-label" htmlFor={`ai-finding-${key}`}>
                        {item}
                      </label>
                    </div>
                  );
                })}
              </div>
            ))}

            {parsed.questions.length > 0 && (
              <div className="ai-questions">
                <p className="ai-section-title">
                  Ask your server <span className="ai-note">(for you at the table, not added to your review)</span>
                </p>
                <ul>
                  {parsed.questions.map((question) => (
                    <li key={question}>{question}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {flagList.length > 0 && (
            <p className="ai-flags mb-0">
              This touches on {flagList.length === 1 ? 'a kitchen question' : `${flagList.length} kitchen questions`} above:{' '}
              {flagList.map((field, i) => (
                <React.Fragment key={field}>
                  {i > 0 && ', '}
                  <button type="button" className="btn btn-link ai-flag-link" onClick={() => onShowFlag(field)}>
                    {flagLabels[field]}
                  </button>
                </React.Fragment>
              ))}
              . Answer them with what the restaurant told you.
            </p>
          )}

          <div className="ai-footer">
            <p className="form-text mb-0">AI can be wrong, and a photo can't show cross-contamination. Always confirm with the restaurant.</p>
            <button type="button" className="btn btn-sm btn-outline-success" onClick={importIntoComments} disabled={!importText || upToDate}>
              {upToDate ? 'In your comments ✓' : imported ? 'Update my comments' : 'Add checked items to my comments'}
            </button>
          </div>
          {message && (
            <p className={`mb-0 ${message.error ? 'text-danger' : 'form-text'}`} role={message.error ? 'alert' : 'status'}>
              {message.text}
            </p>
          )}
        </>
      )}
    </div>
  );
}
