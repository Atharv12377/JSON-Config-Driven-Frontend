import Link from 'next/link';
import { getFlowConfigs } from '../src/lib/flowRegistry.js';

export const dynamic = 'force-dynamic';

const FLOW_PRESENTATION = {
  'flight-booking': { title: 'Flights', description: 'Plan a one-way trip or round journey with a guided booking flow.', tag: 'POPULAR', icon: '✈', meta: 'Route · Dates · Travellers' },
  'hotel-booking': { title: 'Hotels', description: 'Configure your stay, choose a room type and review guest details.', tag: 'STAYS', icon: '⌂', meta: 'Destination · Stay · Guests' },
  'movie-booking': { title: 'Movies', description: 'Explore how the same reusable engine can power another booking type.', tag: 'DEMO FLOW', icon: '▣', meta: 'Film · Format · Seats' },
};

function presentFlow({ id, config }) {
  const known = FLOW_PRESENTATION[id] || {};
  const title = known.title || config.flowTitle;
  const words = config.steps.map((step) => step.title).slice(0, 3);
  return {
    id,
    title,
    description: known.description || config.description || `Complete the ${config.flowTitle.toLowerCase()} steps in this guided booking experience.`,
    tag: known.tag || 'NEW FLOW',
    icon: known.icon || '◇',
    meta: known.meta || words.join(' · '),
  };
}

export default function HomePage() {
  const FLOWS = getFlowConfigs().map(presentFlow);
  return (
    <main className="site-shell home-page">
      <header className="site-header">
        <Link href="/" className="brand" aria-label="FlowEngine home">
          <span className="brand-mark">f</span>
          <span>flow<span className="brand-light">engine</span></span>
        </Link>
        <nav className="top-nav" aria-label="Main navigation">
          <a href="#booking-options">Explore flows</a>
          <a href="#how-it-works">How it works</a>
          <Link href="/admin">Admin studio ↗</Link>
        </nav>
        <span className="header-status"><span /> Demo environment</span>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> CONFIGURATION-DRIVEN BOOKING</div>
          <h1>Every journey starts<br />with a <span>simple flow.</span></h1>
          <p className="hero-description">
            Explore guided booking experiences powered by one reusable engine. Each flow is described in JSON, so the steps and fields can change without rebuilding the interface from scratch.
          </p>
          <div className="hero-actions">
            <a href="#booking-options" className="button button-primary">Explore booking flows <span aria-hidden="true">↗</span></a>
            <a href="#how-it-works" className="text-link">See how it works <span aria-hidden="true">↓</span></a>
          </div>
          <div className="hero-proof">
            <span className="proof-icon">✓</span>
            <span>One engine</span><i />
            <span>Reusable components</span><i />
            <span>Config-led journeys</span>
          </div>
        </div>
        <div className="hero-visual" aria-label="Illustration of a booking flow">
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="visual-card visual-card-main">
            <div className="visual-card-top"><span className="mini-icon">✈</span><span className="visual-kicker">YOUR NEXT JOURNEY</span><span className="status-pill">Ready to plan</span></div>
            <div className="route-row"><div><span className="route-label">FROM</span><strong>DEL</strong><small>New Delhi</small></div><div className="route-line"><span>↔</span></div><div className="route-destination"><span className="route-label">TO</span><strong>BOM</strong><small>Mumbai</small></div></div>
            <div className="visual-divider" />
            <div className="visual-meta"><div><span className="route-label">TRIP TYPE</span><strong>Round trip</strong></div><div><span className="route-label">TRAVELLERS</span><strong>2 adults</strong></div></div>
            <div className="visual-progress"><span /><span /><span /><span /></div>
            <div className="visual-foot"><span>Flow generated from JSON</span><span className="tiny-check">✓</span></div>
          </div>
          <div className="floating-note note-top"><span className="note-icon blue">{ '{ }' }</span><span><strong>JSON configuration</strong><small>Defines each step</small></span></div>
          <div className="floating-note note-bottom"><span className="note-icon green">✓</span><span><strong>Validation complete</strong><small>Ready for next step</small></span></div>
        </div>
      </section>

      <section className="booking-section" id="booking-options">
        <div className="section-heading">
          <div><span className="section-kicker">CHOOSE YOUR EXPERIENCE</span><h2>Where would you like to go?</h2><p>Start a flow and follow each step at your own pace.</p></div>
          <span className="flow-count">{String(FLOWS.length).padStart(2, '0')} <span>available flows</span></span>
        </div>
        <div className="booking-grid">
          {FLOWS.map((flow, index) => (
            <Link key={flow.id} href={`/flow/${flow.id}`} className={`booking-card booking-card-${index + 1}`} id={`card-${flow.id}`}>
              <div className="booking-card-head"><span className="booking-icon">{flow.icon}</span><span className="card-tag">{flow.tag}</span></div>
              <h3>{flow.title}</h3>
              <p className="booking-card-description">{flow.description}</p>
              <div className="booking-card-meta"><span>{flow.meta}</span><span className="card-arrow">↗</span></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-intro"><span className="section-kicker">BEHIND THE EXPERIENCE</span><h2>One engine.<br /><span>Many possibilities.</span></h2><p>The interface is separated from the booking rules. A configuration describes the journey; reusable components render it.</p></div>
        <div className="how-steps">
          <article className="how-step"><span className="how-number">01</span><div><h3>Describe it in JSON</h3><p>Steps, field types, validation rules and transitions live in a structured configuration.</p></div><span className="step-symbol">{ '{ }' }</span></article>
          <article className="how-step"><span className="how-number">02</span><div><h3>Validate on the server</h3><p>Next.js loads the selected configuration and checks its structure before rendering the flow.</p></div><span className="step-symbol">✓</span></article>
          <article className="how-step"><span className="how-number">03</span><div><h3>Render and navigate</h3><p>The flow engine selects reusable fields and evaluates transitions from the user's answers.</p></div><span className="step-symbol">↗</span></article>
        </div>
      </section>

      <footer className="site-footer"><Link href="/" className="brand brand-footer"><span className="brand-mark">f</span><span>flow<span className="brand-light">engine</span></span></Link><p>A demonstration of JSON-config-driven booking flows.</p><span className="footer-badge"><span /> Built for exploration</span></footer>
    </main>
  );
}
