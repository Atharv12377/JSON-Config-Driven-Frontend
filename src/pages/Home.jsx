import { Link } from 'react-router-dom';
import '../styles/Home.css';

const FLOWS = [
  {
    id: 'flight-booking',
    title: 'Flight Booking',
    description: 'Search and book flights. Supports one-way and round-trip with conditional step branching.',
    accent: '#2d5be3',
  },
  {
    id: 'hotel-booking',
    title: 'Hotel Booking',
    description: 'Find and reserve a hotel room. Select your dates, room type, and guest count.',
    accent: '#0e7a4f',
  },
  {
    id: 'movie-booking',
    title: 'Movie Booking',
    description: 'Choose a film, select a format, pick a showtime, and reserve your seats.',
    accent: '#92600a',
  },
];

export function Home() {
  return (
    <main className="home-page">

      {/* Wordmark */}
      <nav className="home-nav">
        <span className="home-wordmark">Flow<span>Engine</span></span>
      </nav>

      {/* Hero */}
      <div className="home-hero">
        <span className="home-eyebrow">Prototype — College Final Year Project</span>
        <h1 className="home-title">One engine.<br />Every booking flow.</h1>
        <p className="home-subtitle">
          A single JSON file describes an entire booking flow — its steps, fields,
          and navigation logic. A <strong>generic engine</strong> reads it and renders
          the correct UI at runtime.
        </p>
      </div>

      {/* Flow Cards */}
      <p className="home-section-label">Select a flow</p>
      <div className="flow-cards">
        {FLOWS.map(flow => (
          <Link
            key={flow.id}
            to={`/flow/${flow.id}`}
            className="flow-card"
            style={{ '--card-accent': flow.accent }}
            id={`card-${flow.id}`}
          >
            <div className="flow-card-accent" aria-hidden="true" />
            <h2 className="flow-card-title">{flow.title}</h2>
            <p className="flow-card-desc">{flow.description}</p>
            <span className="flow-card-cta">Open flow &rarr;</span>
          </Link>
        ))}
      </div>

      {/* Explainer */}
      <hr className="home-divider" />
      <div className="home-explainer">
        <h3>How it works</h3>
        <ol className="explainer-list">
          <li>A <strong>JSON config file</strong> declares every step, field, and transition rule for a booking type.</li>
          <li>The <strong>Flow Engine</strong> reads that config and renders the correct UI — no hardcoded components per flow.</li>
          <li>To add a new booking type, write a new JSON file — <em>no React code required</em>.</li>
        </ol>
      </div>

    </main>
  );
}
