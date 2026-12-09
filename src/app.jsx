import React from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './app.css';
import { BrowserRouter, NavLink, Link, Route, Routes } from 'react-router-dom';
import { Home } from './home/home';
import { Browse } from './browse/browse';
import { Restaurant } from './restaurant/restaurant';
import { Review } from './review/review';
import { MyReviews } from './myReviews/myReviews';
import { getCurrentUser, logout as logoutRequest } from './data/userStore';
import { connect } from './data/liveSocket';

export default function App() {
  // The service remembers who is logged in with a cookie. The frontend only keeps the name it shows.
  const [userName, setUserName] = React.useState('');
  // The pages wait until the service has answered, so a logged in user never sees a flash of "Log in"
  const [authChecked, setAuthChecked] = React.useState(false);

  React.useEffect(() => {
    getCurrentUser().then((name) => {
      setUserName(name);
      setAuthChecked(true);
    });
  }, []);

  // Open the WebSocket as soon as the app loads. It stays open while the user moves between pages.
  React.useEffect(() => {
    connect();
  }, []);

  function login(name) {
    setUserName(name);
  }

  function logout() {
    // Tell the service to forget the token, then clear the name the frontend is showing
    logoutRequest();
    setUserName('');
  }

  return (
    <BrowserRouter>
      <div className="app">
        <header>
          <nav className="navbar navbar-expand-md navbar-dark">
            <div className="container">
              <Link className="navbar-brand" to="/">
                <h1>
                  <svg className="brand-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M12 2 4 5v6c0 5 3.4 9.5 8 11 4.6-1.5 8-6 8-11V5l-8-3Z" />
                    <path className="brand-check" d="m8.5 12 2.5 2.5 4.5-5" />
                  </svg>
                  GlutenGuard
                </h1>
              </Link>
              <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav" aria-controls="mainNav" aria-expanded="false" aria-label="Toggle navigation">
                <span className="navbar-toggler-icon"></span>
              </button>
              <div className="collapse navbar-collapse" id="mainNav">
                <ul className="navbar-nav me-auto">
                  <li className="nav-item">
                    <NavLink className="nav-link" to="/">
                      Home
                    </NavLink>
                  </li>
                  <li className="nav-item">
                    <NavLink className="nav-link" to="/browse">
                      Browse Reviews
                    </NavLink>
                  </li>
                  <li className="nav-item">
                    <NavLink className="nav-link" to="/my-reviews">
                      My Reviews
                    </NavLink>
                  </li>
                </ul>
                <p className="welcome">
                  Welcome, <span id="username">{userName || 'guest'}</span>
                  {userName && (
                    <Link className="logout-link" to="/" onClick={logout}>
                      Logout
                    </Link>
                  )}
                </p>
              </div>
            </div>
          </nav>
        </header>

        {authChecked && (
          <Routes>
            <Route path="/" element={<Home userName={userName} onLogin={login} onLogout={logout} />} />
            <Route path="/browse" element={<Browse />} />
            <Route path="/restaurant/:id" element={<Restaurant userName={userName} />} />
            <Route path="/review/:id" element={<Review userName={userName} />} />
            <Route path="/my-reviews" element={<MyReviews userName={userName} onLogout={logout} />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        )}

        <footer>
          <div className="container footer-inner">
            <p>Blake Gertsch</p>
            <a href="https://github.com/blakeg9944/Fall2026Startup">GitHub Repository</a>
          </div>
          <div className="container">
            <p className="footer-note">Most reviews here are sample data for a class demo.</p>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}

function NotFound() {
  return (
    <main className="container">
      <section className="gg-card text-center">
        <h2>404: Page not found</h2>
        <p>We couldn't find that page.</p>
        <Link className="btn btn-success" to="/">
          Back to Home
        </Link>
      </section>
    </main>
  );
}
