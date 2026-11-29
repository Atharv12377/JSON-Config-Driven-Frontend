import Link from 'next/link';
import { FlowBuilder } from '../../../../src/components/admin/FlowBuilder';
import { flowSamples } from '../../../../src/lib/flowSamples';

export default function UploadPage() {
  return <main className="admin-shell">
    <header className="admin-header"><Link href="/admin">Back to studio</Link></header>
    <section className="admin-hero"><h1>Upload a flow</h1></section>
    <FlowBuilder samples={flowSamples} uploadFirst />
  </main>;
}
