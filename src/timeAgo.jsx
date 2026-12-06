import React from 'react';

// "a moment ago", "42 seconds ago", "3 minutes ago"
export function timeAgo(time) {
  const seconds = Math.round((Date.now() - time) / 1000);
  if (seconds < 10) return 'a moment ago';
  if (seconds < 60) return `${seconds} seconds ago`;
  return `${Math.floor(seconds / 60)} minutes ago`;
}

// A feed item's age. It redraws itself every few seconds, because nothing else re-renders a page that is just sitting there.
export function TimeAgo({ time }) {
  const [, redraw] = React.useReducer((count) => count + 1, 0);
  React.useEffect(() => {
    const timer = setInterval(redraw, 5000);
    return () => clearInterval(timer);
  }, []);
  return <time className="feed-time">{timeAgo(time)}</time>;
}
