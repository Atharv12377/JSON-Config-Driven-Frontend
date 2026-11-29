import Link from 'next/link';
import { DeleteFlowButton } from '../../src/components/admin/DeleteFlowButton';
import { PROTECTED_FLOWS } from '../../src/lib/protectedFlows.js';
import { readBookings } from '../../src/lib/bookingStore.js';
import { getFlowConfigs } from '../../src/lib/flowRegistry.js';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const flows = getFlowConfigs();
  let bookings = [];
  let bookingError = '';
  try {
    bookings = await readBookings();
  } catch (error) {
    bookingError = error.status === 503 ? error.message : 'Unable to load bookings.';
  }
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
      <section className="admin-list-section">
        <h2>Bookings</h2>
        {bookingError ? <p role="alert">{bookingError}</p> : bookings.length === 0 ? <p>No bookings yet.</p> : (
          <div className="admin-bookings">
            <table>
              <thead><tr><th>Reference</th><th>Flow</th><th>Resource</th><th>Units</th><th>Created (UTC)</th></tr></thead>
              <tbody>{bookings.map((booking) => (
                <tr key={booking.reference}><td>{booking.reference}</td><td>{booking.flowId}</td>
                  <td>{booking.resource ?? 'Form submission'}</td><td>{booking.units ?? '—'}</td>
                  <td>{booking.createdAt.toISOString()}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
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
              <div className="admin-flow-symbol">{config.branding.icon ?? '?'}</div>
              <div className="admin-flow-info"><h3>{config.title}</h3><p><code>{id}</code> <span>·</span> {config.layout.flow.length} {config.layout.flow.length === 1 ? 'step' : 'steps'}</p></div>
              <span className="admin-status"><i /> Available</span>
              <Link href={`/flow/${id}`} className="admin-outline-button">Preview ↗</Link>
              <Link href={`/admin/flows/${id}/edit`} className="admin-outline-button">Edit</Link>
              {!PROTECTED_FLOWS.has(id) && <DeleteFlowButton id={id} title={config.title} />}
            </article>
          ))}
        </div>
      </section>
      <div className="admin-notice"><span>i</span><p>Configurations are stored in <code>src/configs</code>. Bookings are stored in MongoDB.</p></div>
    </main>
  );
}
