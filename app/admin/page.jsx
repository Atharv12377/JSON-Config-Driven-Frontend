import Link from 'next/link';
import { DeleteFlowButton } from '../../src/components/admin/DeleteFlowButton';
import { PROTECTED_FLOWS } from '../../src/lib/protectedFlows.js';
import { getFlowConfigs } from '../../src/lib/flowRegistry.js';

export const dynamic = 'force-dynamic';

export default function AdminPage() {
  const flows = getFlowConfigs();
  return (
    <main className="admin-shell">
      <header className="admin-header">
        <Link href="/" className="brand" aria-label="FlowEngine home"><span className="brand-mark">f</span><span>flow<span className="brand-light">engine</span></span></Link>
        <Link href="/" className="admin-back-link">← Back to website</Link>
      </header>
      <section className="admin-hero">
        <div><span className="section-kicker">WORKSPACE / CONFIGURATION</span><h1>Booking flow studio</h1><p>Create booking experiences without writing JSON or changing frontend code.</p></div>
        <div className="builder-success-actions"><Link href="/admin/flows/upload" className="admin-outline-button">Upload JSON</Link><Link href="/admin/flows/new" className="admin-primary-button">Create a flow</Link></div>
      </section>
      <section className="admin-stats" aria-label="Workspace summary">
        <div className="admin-stat"><span>Available flows</span><strong>{flows.length}</strong><small>Configurations detected</small></div>
        <div className="admin-stat"><span>Reusable engine</span><strong>01</strong><small>Shared booking renderer</small></div>
        <div className="admin-stat"><span>Configuration</span><strong>JSON</strong><small>Generated automatically</small></div>
      </section>
      <section className="admin-list-section">
        <div className="admin-section-heading"><div><span className="section-kicker">YOUR CONFIGURATIONS</span><h2>Booking flows</h2></div><span className="admin-count">{flows.length} flows</span></div>
        <div className="admin-flow-list">
          {flows.map(({ id, config }) => (
            <article className="admin-flow-row" key={id}>
              <div className="admin-flow-symbol">{config.icon ?? '?'}</div>
              <div className="admin-flow-info"><h3>{config.flowTitle}</h3><p><code>{id}</code> <span>·</span> {config.steps.length} {config.steps.length === 1 ? 'step' : 'steps'}</p></div>
              <span className="admin-status"><i /> Available</span>
              <Link href={`/flow/${id}`} className="admin-outline-button">Preview ↗</Link>
              {!PROTECTED_FLOWS.has(id) && <DeleteFlowButton id={id} title={config.flowTitle} />}
            </article>
          ))}
        </div>
      </section>
      <div className="admin-notice"><span>i</span><p><strong>Development prototype</strong> Configurations created here are saved as JSON files in <code>src/configs</code>. Before deploying to serverless hosting, connect persistent storage (such as MongoDB) and protect admin APIs with authentication.</p></div>
    </main>
  );
}
