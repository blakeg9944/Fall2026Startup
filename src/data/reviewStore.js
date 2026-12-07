// Reviews are kept by the service. These functions call its review endpoints with fetch.
// Reading never throws: a failed request gives an empty list (or null), so a page just shows no reviews.
// Writing throws an Error with the service's message, so the page can show it to the user.
// The service adds each review's id, author, and date, and checks that only the author edits or deletes it.

export async function getReviews() {
  return (await readJson('/api/reviews')) ?? [];
}

export async function getReviewsForRestaurant(restaurantId) {
  return newestFirst((await readJson(`/api/reviews?restaurantId=${encodeURIComponent(restaurantId)}`)) ?? []);
}

export async function getReviewsByUser(userName) {
  return newestFirst((await readJson(`/api/reviews?userName=${encodeURIComponent(userName)}`)) ?? []);
}

export async function getReview(id) {
  return readJson(`/api/reviews/${encodeURIComponent(id)}`);
}

export async function addReview(review) {
  return writeJson('/api/reviews', 'POST', review);
}

export async function updateReview(id, changes) {
  return writeJson(`/api/reviews/${encodeURIComponent(id)}`, 'PUT', changes);
}

export async function deleteReview(id) {
  await writeJson(`/api/reviews/${encodeURIComponent(id)}`, 'DELETE');
}

// Longest comment the service accepts
export const maxCommentLength = 2000;

// Largest photo the service accepts, and the types it accepts. The service checks both again, so these only give quick feedback.
export const maxPhotoBytes = 2 * 1024 * 1024;
export const photoTypes = ['image/jpeg', 'image/png', 'image/webp'];

// Attaches a photo to a review, replacing the one it has. Returns the updated review.
export async function uploadPhoto(reviewId, file) {
  // The browser sets the multipart Content-Type itself, because it has to include the boundary between the fields
  const body = new FormData();
  body.append('photo', file);
  return sendRequest(`/api/reviews/${encodeURIComponent(reviewId)}/photo`, { method: 'PUT', body });
}

export async function removePhoto(reviewId) {
  await sendRequest(`/api/reviews/${encodeURIComponent(reviewId)}/photo`, { method: 'DELETE' });
}

// Asks AI where gluten could hide in a photo. The service streams the answer as plain text, so onText is called
// with the whole answer so far each time more arrives. Pass an AbortSignal to stop early. Throws an Error with a message
// to show the user when the request fails.
export async function analyzePhoto(file, onText, signal) {
  const body = new FormData();
  body.append('photo', file);
  let response;
  try {
    response = await fetch('/api/analyze-photo', { method: 'POST', body, signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Could not reach the server. Please try again.');
  }
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.msg ?? 'Something went wrong. Please try again.');
  }

  // Read the body piece by piece instead of waiting for all of it. TextDecoderStream turns the bytes into text,
  // and keeps a character that was split across two pieces together.
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text;
    text += value;
    onText(text);
  }
}

// Applies a review message from the WebSocket to a list of reviews and returns the new list.
// The message is { action: 'created' | 'updated' | 'deleted', review }. A review that is already in the list is replaced
// instead of added again, so a message that arrives twice (or one that races with a page load) can't show a review twice.
// A new review goes first, because the pages list the newest reviews first.
export function applyReviewEvent(reviews, { action, review }) {
  if (action === 'deleted') {
    return reviews.filter((item) => item.id !== review.id);
  }
  return reviews.some((item) => item.id === review.id) ? reviews.map((item) => (item.id === review.id ? review : item)) : [review, ...reviews];
}

async function readJson(url) {
  try {
    const response = await fetch(url);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

async function writeJson(url, method, body) {
  return sendRequest(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
}

async function sendRequest(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new Error('Could not reach the server. Please try again.');
  }
  // DELETE answers 204 with no body
  const result = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    throw new Error(result?.msg ?? 'Something went wrong. Please try again.');
  }
  return result;
}

function newestFirst(reviews) {
  return [...reviews].sort((a, b) => b.date.localeCompare(a.date));
}
