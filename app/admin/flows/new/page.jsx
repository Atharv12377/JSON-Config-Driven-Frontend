import Link from 'next/link';
import { FlowBuilder } from '../../../../src/components/admin/FlowBuilder.jsx';

export default function NewFlowPage() {
  return (
    <main className="admin-shell">
      <header className="admin-header"><Link href="/admin" className="brand"><span className="brand-mark">f</span><span>flow<span className="brand-light">engine</span></span></Link><Link href="/admin" className="admin-back-link">← All flows</Link></header>
      <section className="admin-hero admin-hero--compact"><div><span className="section-kicker">FLOW BUILDER / NEW</span><h1>Create a booking flow</h1><p>Describe the experience in plain language. We'll generate the JSON configuration for you.</p></div></section>
      <FlowBuilder />
    </main>
  );
}
