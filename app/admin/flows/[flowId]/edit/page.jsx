import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FlowBuilder } from '../../../../../src/components/admin/FlowBuilder';
import { getFlowConfigById } from '../../../../../src/lib/flowRegistry';
import { flowSamples } from '../../../../../src/lib/flowSamples';

export const dynamic = 'force-dynamic';

export default async function EditFlowPage({ params }) {
  const { flowId } = await params;
  const flow = getFlowConfigById(flowId);
  if (!flow) notFound();
  return <main className="admin-shell">
    <header className="admin-header"><Link href="/admin">Back to studio</Link></header>
    <section className="admin-hero"><h1>Edit {flow.config.title}</h1></section>
    <FlowBuilder samples={flowSamples} initial={flow.config} />
  </main>;
}
