import React from 'react';
import { Link } from 'react-router-dom';
import { getPlacesByIds } from '../data/places';
import { applyReviewEvent, getReviews } from '../data/reviewStore';
import { subscribe } from '../data/liveSocket';
import { badgeClass, formatRating, summarize } from '../data/stats';
import { TimeAgo } from '../timeAgo';
import { ReviewMap } from './reviewMap';
import './browse.css';

export function Browse() {
  const [reviews, setReviews] = React.useState([]);
  const [places, setPlaces] = React.useState([]);
  const [activity, setActivity] = React.useState([]);
  const [placesFailed, setPlacesFailed] = React.useState(false);

  // Load the reviews when the page opens, and listen for changes while it is open.
  // The socket's onOpen also runs after a reconnect, which reloads anything that changed while the connection was down.
  React.useEffect(() => {
    getReviews().then(setReviews);
    return subscribe({
      onOpen: () => getReviews().then(setReviews),
      onMessage: (message) => {
        if (message.type !== 'review') return;
        setReviews((previous) => applyReviewEvent(previous, message));
        // Only a brand new review goes in the feed. Edits and deletes just change the table.
        if (message.action === 'created') {
          const { id, userName, restaurantId } = message.review;
          setActivity((previous) => [{ id, userName, restaurantId, time: Date.now() }, ...previous].slice(0, 5));
        }
      },
    });
  }, []);

  // Look up the restaurants that have reviews. The key is the list of place IDs, so it only runs when a new restaurant appears.
  const placeIds = [...new Set(reviews.map((review) => review.restaurantId))].join(',');
  React.useEffect(() => {
    if (!placeIds) {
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

  // One row per restaurant that has at least one review, best rated first.
  // Worked out on every render, so a new or deleted review changes the table.
  const rows = places
    .map((place) => ({ place, summary: summarize(reviews.filter((review) => review.restaurantId === place.id)) }))
    .filter((row) => row.summary.count > 0)
    .sort((a, b) => b.summary.rating - a.summary.rating);

  // Memoized so the map only redraws its pins when the places or reviews change, not every time a live activity item arrives
  const mapPlaces = React.useMemo(() => places.filter((place) => reviews.some((review) => review.restaurantId === place.id)), [places, reviews]);

  return (
    <main className="container">
      <div className="page-intro">
        <h2>Browse reviews near you</h2>
        <p>Every pin is a restaurant that GlutenGuard users have reviewed. Pick one to read the full safety profile.</p>
      </div>

      {placesFailed && (
        <p className="text-danger" role="alert">
          Couldn't load the restaurant list. Please refresh to try again.
        </p>
      )}

      <div className="browse-grid">
        <section className="gg-card" id="map">
          <h3>Map</h3>
          <div className="map-frame">
            <ReviewMap places={mapPlaces} />
          </div>
          <p className="placeholder-note">Pins are the restaurants GlutenGuard users have reviewed. The map and place data are provided by Google.</p>
        </section>

        <section className="gg-card" id="restaurant-list">
          <h3>Reviewed restaurants</h3>
          {rows.length === 0 ? (
            <p>No restaurants have been reviewed yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Restaurant</th>
                    <th>Address</th>
                    <th>Rating</th>
                    <th>Reviews</th>
                    <th>Separate fryer</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ place, summary }) => (
                    <tr key={place.id}>
                      <td>
                        <Link to={`/restaurant/${place.id}`}>{place.name}</Link>
                      </td>
                      <td>{place.address}</td>
                      <td>
                        <span className={`rating-badge ${badgeClass(summary.rating)}`}>{formatRating(summary.rating)}</span>
                      </td>
                      <td>{summary.count}</td>
                      <td className={`answer-${summary.fryer.level === 'unknown' ? 'na' : summary.fryer.level}`}>{summary.fryer.level === 'unknown' ? 'N/A' : summary.fryer.label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="placeholder-note">Ratings are calculated from the reviews stored by the GlutenGuard service.</p>
        </section>

        <section className="gg-card" id="recent-activity">
          <h3>Recent activity</h3>
          {activity.length === 0 ? (
            <p className="feed-empty">Waiting for activity...</p>
          ) : (
            <ul className="live-feed">
              {activity.map((event) => (
                <li key={event.id}>
                  <span>
                    {event.userName} reviewed {places.find((place) => place.id === event.restaurantId)?.name ?? 'a restaurant'}
                    <TimeAgo time={event.time} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="placeholder-note">New reviews appear here in real time over a WebSocket.</p>
        </section>
      </div>
    </main>
  );
}
