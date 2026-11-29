import { notFound } from 'next/navigation';
import { FlowEngine } from '../../../src/engine/FlowEngine';
import { getFlowConfigById } from '../../../src/lib/flowRegistry.js';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false } };

export default async function EmbedPage({ params }) {
  const { flowId } = await params;
  const flow = getFlowConfigById(flowId);
  if (!flow) notFound();
  const { config } = flow;

  return (
    <main className="embed-flow" style={{ '--blue': config.brand?.primaryColor }}>
      <h1>{config.brand?.name ?? config.flowTitle}</h1>
      <FlowEngine config={config} embedded />
    </main>
  );
}
