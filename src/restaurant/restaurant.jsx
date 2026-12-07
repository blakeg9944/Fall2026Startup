import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPlaceDetails } from '../data/places';
import { LocationMap } from './locationMap';
import { applyReviewEvent, getReviewsForRestaurant } from '../data/reviewStore';
import { send, subscribe } from '../data/liveSocket';
import { badgeClass, formatRating, reviewRating, summarize } from '../data/stats';
import { TimeAgo } from '../timeAgo';
import './restaurant.css';

const answerLabels = { yes: 'Yes', no: 'No', unsure: 'Unsure' };

// Which summary field goes with each row of the safety profile
const practiceRows = [
  { key: 'fryer', label: 'Separate fryer' },
  { key: 'grill', label: 'Separate grill' },
  { key: 'prep', label: 'Separate prep surface' },
  { key: 'menu', label: 'Dedicated gluten-free menu' },
  { key: 'staff', label: 'Staff trained on celiac safety' },
];

export function Restaurant({ userName }) {
  const { id } = useParams();
  // undefined means still loading, null means the id doesn't match any restaurant
  const [place, setPlace] = React.useState(undefined);
  const [reviews, setReviews] = React.useState([]);
  // True when the service could not be reached or answered with an error
  const [loadFailed, setLoadFailed] = React.useState(false);
  // null until the service has told us how many people are here
  const [viewers, setViewers] = React.useState(null);
  const [events, setEvents] = React.useState([]);

  // Runs after the first render and again whenever the id in the URL changes
  React.useEffect(() => {
    // If the id changes before the answers arrive, the old answers are ignored so they can't overwrite the new restaurant's data
    let ignore = false;
    setPlace(undefined);
    setLoadFailed(false);
    getPlaceDetails(id)
      .then((found) => {
        if (!ignore) setPlace(found);
      })
      .catch(() => {
        if (!ignore) setLoadFailed(true);
      });
    getReviewsForRestaurant(id).then((loaded) => {
      if (!ignore) setReviews(loaded);
    });
    return () => {
      ignore = true;
    };
  }, [id]);

  // Live updates for this restaurant. It runs again when the id changes, so each page only hears about its own restaurant.
  // The cleanup stops listening and tells the service this browser left, which lowers everyone else's viewer count.
  React.useEffect(() => {
    let ignore = false;
    setViewers(null);
    setEvents([]);
    const unsubscribe = subscribe({
      // Runs on every connect, so a reconnect after a redeploy rejoins this restaurant and reloads anything that was missed
      onOpen: () => {
        send({ type: 'view', restaurantId: id });
        getReviewsForRestaurant(id).then((loaded) => {
          if (!ignore) setReviews(loaded);
        });
      },
      onMessage: (message) => {
        if (message.type === 'viewers' && message.restaurantId === id) {
          setViewers(message.count);
        }
        if (message.type === 'writing' && message.restaurantId === id) {
          setEvents((previous) => [{ id: crypto.randomUUID(), text: 'Someone started writing a review', time: Date.now() }, ...previous].slice(0, 5));
        }
        if (message.type === 'review' && message.review.restaurantId === id) {
          setReviews((previous) => applyReviewEvent(previous, message));
          if (message.action === 'created') {
            const text = `${message.review.userName} posted a ${formatRating(reviewRating(message.review))} review`;
            setEvents((previous) => [{ id: message.review.id, text, time: Date.now() }, ...previous].slice(0, 5));
          }
        }
      },
    });
    return () => {
      ignore = true;
      unsubscribe();
      send({ type: 'view', restaurantId: null });
    };
  }, [id]);

  // Worked out from the reviews on every render, so it is always in step with the table
  const summary = summarize(reviews);

  if (loadFailed) {
    return (
      <main className="container">
        <section className="gg-card text-center">
          <h2>Couldn't load this restaurant</h2>
          <p>The service didn't respond. Please try again in a moment.</p>
        </section>
      </main>
    );
  }

  if (place === undefined) {
    return <main className="container" />;
  }

  if (place === null) {
    return (
      <main className="container">
        <section className="gg-card text-center">
          <h2>Restaurant not found</h2>
          <p>We couldn't find a restaurant with that id.</p>
          <Link className="btn btn-success" to="/">
            Search for a restaurant
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="container">
      <div className="page-intro">
        <h2>{place.name}</h2>
        <p>
          {place.address}. {place.hours}.
        </p>
      </div>

      <div className="restaurant-grid">
        <section className="gg-card" id="safety-profile">
          <h3>Gluten-free safety profile</h3>
          <div className="rating-summary">
            {summary.rating === null ? (
              <p>No reviews yet, so there is no rating.</p>
            ) : (
              <>
                <span className={`rating-badge ${badgeClass(summary.rating)}`}>{formatRating(summary.rating)}</span>
                <p>
                  Cross-contamination rating from{' '}
                  <strong>
                    {summary.count} {summary.count === 1 ? 'review' : 'reviews'}
                  </strong>
                </p>
              </>
            )}
          </div>
          <ul className="practice-list">
            {practiceRows.map(({ key, label }) => {
              const practice = summary[key];
              return (
                <li key={key} className={`practice-${practice.level}`}>
                  <span>
                    <span className="practice-icon" aria-hidden="true"></span>
                    {label}
                  </span>{' '}
                  <span>
                    <strong className={`answer-${practice.level === 'unknown' ? 'unsure' : practice.level}`}>{practice.label}</strong>
                    {practice.total > 0 && ` (${practice.agree} of ${practice.total} agree)`}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="confidence-row">
            <div className={`confidence ${summary.celiac.level}`}>
              <span className="confidence-label">Celiac confidence</span>
              <strong>{summary.celiac.label}</strong>
            </div>
            <div className={`confidence ${summary.sensitive.level}`}>
              <span className="confidence-label">Gluten-sensitive confidence</span>
              <strong>{summary.sensitive.label}</strong>
            </div>
          </div>
          {userName ? (
            <Link className="btn btn-success" to={`/review/${place.id}`}>
              Write a review for this restaurant
            </Link>
          ) : (
            <Link className="btn btn-outline-success" to="/">
              Log in to write a review
            </Link>
          )}
        </section>

        <section className="gg-card" id="location">
          <h3>Location</h3>
          {place.location?.lat == null ? (
            <p>We couldn't find this address on the map.</p>
          ) : (
            <>
              <LocationMap lat={place.location.lat} lng={place.location.lng} name={place.name} />
              <p className="coordinates">
                {place.address} is at{' '}
                <strong>
                  {place.location.lat.toFixed(5)}, {place.location.lng.toFixed(5)}
                </strong>
                .
              </p>
            </>
          )}
          <p className="placeholder-note">The coordinates come from the Google Places API, and the map is drawn with Leaflet using OpenStreetMap tiles.</p>
        </section>

        <section className="gg-card" id="live-activity">
          <h3>Live activity</h3>
          <p className="viewer-count">
            {viewers === null ? (
              'Connecting to live updates...'
            ) : (
              <>
                <strong>{viewers === 1 ? '1 person is' : `${viewers} people are`}</strong> viewing this restaurant right now.
              </>
            )}
          </p>
          {events.length === 0 ? (
            <p className="feed-empty">Waiting for activity...</p>
          ) : (
            <ul className="live-feed">
              {events.map((event) => (
                <li key={event.id}>
                  <span>
                    {event.text}
                    <TimeAgo time={event.time} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="placeholder-note">This feed updates in real time over a WebSocket as other users view and review this restaurant.</p>
        </section>

        <section className="gg-card" id="reviews">
          <h3>Reviews</h3>
          {reviews.length === 0 ? (
            <p>No reviews yet. Be the first to write one.</p>
          ) : (
            <div className="table-responsive">
              <p className="scroll-hint">Swipe to see more →</p>
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Rating</th>
                    <th>Separate fryer</th>
                    <th>Review</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((review) => (
                    <tr key={review.id}>
                      <td className="reviewer">{review.userName}</td>
                      <td>
                        <span className={`rating-badge ${badgeClass(reviewRating(review))}`}>{formatRating(reviewRating(review))}</span>
                      </td>
                      <td className={`answer-${review.fryer}`}>{answerLabels[review.fryer]}</td>
                      <td className="review-text">
                        {review.comments}
                        {/* A click opens the full size photo in a new tab */}
                        {review.photos?.map((photo) => (
                          <a key={photo.src} className="review-photo" href={photo.src} target="_blank" rel="noreferrer">
                            <img src={photo.src} alt={photo.alt} loading="lazy" />
                          </a>
                        ))}
                      </td>
                      <td>{review.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="placeholder-note">Reviews load from the GlutenGuard service when this page opens, then update live as people post, edit, or delete them.</p>
        </section>
      </div>
    </main>
  );
}
