import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FlowEngine } from '../../../src/engine/FlowEngine';
import { getFlowConfigs, getFlowConfigById } from '../../../src/lib/flowRegistry.js';

export const dynamic = 'force-dynamic';

const FLOW_DETAILS = {
  'flight-booking': { icon: '✈', eyebrow: 'TRAVEL PLANNER', note: 'A few details and you are on your way.', benefits: ['Guided step-by-step journey', 'Input validation along the way', 'Review before submitting'] },
  'hotel-booking': { icon: '⌂', eyebrow: 'STAY PLANNER', note: 'Shape your stay around the details that matter.', benefits: ['Flexible stay details', 'Guest and room preferences', 'Review before submitting'] },
  'movie-booking': { icon: '▣', eyebrow: 'MOVIE PLANNER', note: 'A different booking experience, powered by the same engine.', benefits: ['Config-driven form fields', 'Step-based navigation', 'Review before submitting'] },
};

// Keeps known config routes discoverable during production builds. The route is
// also dynamically rendered, so a new JSON file can be picked up after restart.
export function generateStaticParams() {
  return getFlowConfigs().map(({ id }) => ({ flowId: id }));
}

export default async function BookingFlowPage({ params }) {
  const { flowId } = await params;
  const flow = getFlowConfigById(flowId);
  if (!flow) notFound();

  const { config } = flow;
  const details = FLOW_DETAILS[flowId] || {
    icon: '◇',
    eyebrow: 'BOOKING PLANNER',
    note: `Complete the steps to review your ${config.flowTitle.toLowerCase()} details.`,
    benefits: ['Guided step-by-step journey', 'Input validation along the way', 'Review before submitting'],
  };

  return (
    <main className="flow-site-shell">
      <header className="site-header flow-site-header">
        <Link href="/" className="brand" aria-label="FlowEngine home"><span className="brand-mark">f</span><span>flow<span className="brand-light">engine</span></span></Link>
        <nav className="top-nav" aria-label="Main navigation"><Link href="/#booking-options">Booking flows</Link><Link href="/#how-it-works">How it works</Link></nav>
        <Link href="/" className="header-back-link"><span aria-hidden="true">←</span> All experiences</Link>
      </header>

      <div className="flow-page-layout">
        <aside className="flow-aside">
          <Link href="/" className="back-to-flows"><span aria-hidden="true">←</span> All booking flows</Link>
          <div className="flow-aside-icon">{details.icon}</div>
          <p className="section-kicker">{details.eyebrow}</p>
          <h1 className="flow-aside-title">{config.flowTitle}</h1>
          <p className="flow-aside-description">{details.note}</p>
          <div className="aside-rule" />
          <p className="aside-list-heading">WHAT TO EXPECT</p>
          <ul className="aside-benefits">{details.benefits.map((benefit) => <li key={benefit}><span>✓</span>{benefit}</li>)}</ul>
          <div className="aside-help"><span className="help-mark">i</span><p><strong>Demo experience</strong><br />This flow demonstrates the booking process. It does not create a real reservation or take payment.</p></div>
        </aside>

        <section className="flow-main-content" aria-label={`${config.flowTitle} form`}>
          <div className="flow-main-heading"><div><span className="section-kicker">YOUR DETAILS</span><h2>Let's get started</h2></div><span className="secure-note"><span>✓</span> Guided booking</span></div>
          <div className="flow-page-body"><FlowEngine key={flowId} config={config} /></div>
          <p className="flow-privacy-note"><span>◇</span> Your entries are used for this demo flow only.</p>
        </section>
      </div>
      <footer className="flow-footer"><span>© FlowEngine · Config-driven booking demo</span><Link href="/#how-it-works">How it works ↗</Link></footer>
    </main>
  );
}
