import Link from 'next/link';
import { themeStyle } from '../../../src/lib/flowLayout.js';
import { notFound } from 'next/navigation';
import { FlowEngine } from '../../../src/engine/FlowEngine';
import { FlowErrorBoundary } from '../../../src/engine/FlowErrorBoundary';
import { getFlowConfigById } from '../../../src/lib/flowRegistry.js';

export const dynamic = 'force-dynamic';

// oxlint-disable-next-line react/only-export-components -- Next.js reads this route export.
export async function generateMetadata({ params }) {
  const { flowId } = await params;
  const { config } = getFlowConfigById(flowId) ?? {};
  if (!config) return {};
  return {
    title: config.title,
    description: config.description || `Book through the ${config.title} guided form.`,
  };
}

export default async function BookingFlowPage({ params }) {
  const { flowId } = await params;
  const flow = getFlowConfigById(flowId);
  if (!flow) notFound();

  const { config } = flow;
  const benefits = config.branding.benefits ?? ['Guided step-by-step journey', 'Review before submitting'];

  return (
    <main className="flow-site-shell" style={themeStyle(config)}>
      <header className="site-header flow-site-header">
        <Link href="/" className="brand"><span className="brand-mark" aria-hidden="true">f</span><span>flow<span className="brand-light">engine</span></span></Link>
        <nav className="top-nav" aria-label="Main navigation"><Link href="/#booking-options">Booking flows</Link><Link href="/#how-it-works">How it works</Link></nav>
        <Link href="/" className="header-back-link"><span aria-hidden="true">←</span> All experiences</Link>
      </header>

      <div className="flow-page-layout">
        <aside className="flow-aside">
          <Link href="/" className="back-to-flows"><span aria-hidden="true">←</span> All booking flows</Link>
          <div className="flow-aside-icon">{config.branding.icon ?? '?'}</div>
          <p className="section-kicker">{config.branding.name ?? 'Booking planner'}</p>
          <h1 className="flow-aside-title">{config.title}</h1>
          <p className="flow-aside-description">{config.description ?? 'Choose your details and review your booking.'}</p>
          <div className="aside-rule" />
          <p className="aside-list-heading">WHAT TO EXPECT</p>
          <ul className="aside-benefits">{benefits.map((benefit) => <li key={benefit}><span>✓</span>{benefit}</li>)}</ul>
          <div className="aside-help"><span className="help-mark">i</span><p><strong>Demo experience</strong><br />{config.capacityModel !== "none" ? 'Reservations are saved in this demo.' : 'This flow saves your request for review.'}</p></div>
        </aside>

        <section className="flow-main-content" aria-label={`${config.title} form`}>
          <div className="flow-main-heading"><div><span className="section-kicker">YOUR DETAILS</span><h2>Let's get started</h2></div><span className="secure-note"><span>✓</span> Guided booking</span></div>
          <div className="flow-page-body"><FlowErrorBoundary key={flowId}><FlowEngine config={config} /></FlowErrorBoundary></div>
          <p className="flow-privacy-note"><span>◇</span> Your entries are used for this demo flow only.</p>
        </section>
      </div>
      <footer className="flow-footer"><span>© FlowEngine · Config-driven booking demo</span><Link href="/#how-it-works">How it works ↗</Link></footer>
    </main>
  );
}
