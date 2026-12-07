import React from 'react';
import { Link } from 'react-router-dom';
import { getPlacesByIds } from '../data/places';
import { applyReviewEvent, deleteReview, getReviewsByUser } from '../data/reviewStore';
import { subscribe } from '../data/liveSocket';
import { badgeClass, formatRating, reviewRating } from '../data/stats';
import { TimeAgo } from '../timeAgo';
import './myReviews.css';

export function MyReviews({ userName, onLogout }) {
  const [reviews, setReviews] = React.useState([]);
  const [places, setPlaces] = React.useState([]);
  const [notifications, setNotifications] = React.useState([]);
  const [placesFailed, setPlacesFailed] = React.useState(false);

  // Look up the restaurants this user reviewed, so each review can show its restaurant's name.
  // The key is the list of place IDs, so deleting one of several reviews of the same place doesn't look them up again.
  const placeIds = [...new Set(reviews.map((review) => review.restaurantId))].join(',');
  React.useEffect(() => {
    if (!placeIds) {
      setPlaces([]);
      return;
    }
    let ignore = false;
    getPlacesByIds(placeIds.split(','))
      .then((loaded) => {
        if (!ignore) setPlaces(loaded);
      })
      .catch(() => {
        if (!ignore) setPlacesFailed(true);
      });
    return () => {
      ignore = true;
    };
  }, [placeIds]);

  function placeName(restaurantId) {
    return places.find((place) => place.id === restaurantId)?.name;
  }

  // Load this user's reviews on mount, and again if someone else logs in
  React.useEffect(() => {
    let ignore = false;
    if (userName) {
      getReviewsByUser(userName).then((loaded) => {
        if (!ignore) setReviews(loaded);
      });
    } else {
      setReviews([]);
    }
    return () => {
      ignore = true;
    };
  }, [userName]);

  // Listen for review changes while this page is open.
  // Someone else's new review at a restaurant this user has reviewed becomes a notification.
  // The user's own reviews are kept in step too, so a review written or edited in another tab shows up here.
  // The key is the list of restaurants, so it listens again when the user reviews a new place, and deleted reviews stop notifying.
  React.useEffect(() => {
    if (!userName) {
      return;
    }
    const reviewedIds = placeIds.split(',');
    return subscribe({
      onMessage: (message) => {
        if (message.type !== 'review') return;
        const { id, userName: author, restaurantId } = message.review;
        if (author === userName) {
          setReviews((previous) => applyReviewEvent(previous, message));
        } else if (message.action === 'created' && reviewedIds.includes(restaurantId)) {
          setNotifications((previous) => [{ id, userName: author, restaurantId, time: Date.now() }, ...previous].slice(0, 5));
        }
      },
    });
  }, [userName, placeIds]);

  async function remove(review, placeName) {
    if (!window.confirm(`Delete your review of ${placeName}? This can't be undone.`)) {
      return;
    }
    try {
      await deleteReview(review.id);
    } catch (err) {
      window.alert(err.message);
      return;
    }
    // Drop it from state only after the service confirms, so the list and the count update without reloading
    setReviews((previous) => previous.filter((item) => item.id !== review.id));
  }

  if (!userName) {
    return (
      <main className="container">
        <section className="gg-card text-center">
          <h2>Log in to see your reviews</h2>
          <p>Your reviews are tied to your account.</p>
          <Link className="btn btn-success" to="/">
            Log in
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="container">
      <div className="page-intro">
        <h2>My reviews</h2>
      </div>

      {placesFailed && (
        <p className="text-danger" role="alert">
          Couldn't load the restaurant list. Please refresh to try again.
        </p>
      )}

      <div className="my-reviews-grid">
        <section className="gg-card" id="user-summary">
          <div className="avatar" aria-hidden="true">
            {userName[0].toUpperCase()}
          </div>
          <div className="summary-text">
            <p className="signed-in">
              Signed in as <strong>{userName}</strong>
            </p>
            <p className="review-count">
              <strong>{reviews.length}</strong> {reviews.length === 1 ? 'review' : 'reviews'} written. Thanks for helping other people eat safely.
            </p>
          </div>
          <Link className="btn btn-outline-secondary" to="/" onClick={onLogout}>
            Logout
          </Link>
        </section>

        <section className="gg-card" id="replies">
          <h3>New reviews where you've reviewed</h3>
          {notifications.length === 0 ? (
            <p className="feed-empty">No one has reviewed your restaurants since you opened this page.</p>
          ) : (
            <ul className="live-feed">
              {notifications.map((notification) => (
                <li key={notification.id}>
                  <span>
                    {notification.userName} reviewed {placeName(notification.restaurantId) ?? 'a restaurant you reviewed'}
                    <TimeAgo time={notification.time} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="placeholder-note">New reviews at the restaurants you've reviewed arrive here in real time over a WebSocket.</p>
        </section>

        <section className="gg-card" id="review-history">
          <h3>Review history</h3>
          {reviews.length === 0 ? (
            <p>
              You haven't written any reviews yet. <Link to="/">Search for a restaurant</Link> to write your first one.
            </p>
          ) : (
            <ul className="review-list">
              {reviews.map((review) => {
                const name = placeName(review.restaurantId) ?? review.restaurantId;
                const rating = reviewRating(review);
                return (
                  <li className="review-item" key={review.id}>
                    <div className="review-head">
                      <div className="review-title">
                        <Link className="restaurant-link" to={`/restaurant/${review.restaurantId}`}>
                          {name}
                        </Link>
                        <time className="review-date" dateTime={review.date}>
                          {review.date}
                        </time>
                      </div>
                      <span className={`rating-badge ${badgeClass(rating)}`}>{formatRating(rating)}</span>
                    </div>
                    <p className="review-text">{review.comments}</p>
                    {review.photos.length > 0 && (
                      <div className="photo-row">
                        {review.photos.map((photo, i) => (
                          <a key={i} href={photo.src} target="_blank" rel="noreferrer">
                            <img src={photo.src} alt={photo.alt} loading="lazy" />
                          </a>
                        ))}
                      </div>
                    )}
                    <div className="action-buttons">
                      <Link className="btn btn-sm btn-outline-success" to={`/review/${review.restaurantId}?edit=${review.id}`}>
                        Edit
                      </Link>
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(review, name)}>
                        Delete
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="placeholder-note">Your reviews are stored by the GlutenGuard service and can be edited or deleted at any time.</p>
        </section>
      </div>
    </main>
  );
}
