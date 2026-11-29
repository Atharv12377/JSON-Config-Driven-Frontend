import { themeStyle } from '../../../src/lib/flowLayout.js';
import { notFound } from 'next/navigation';
import { FlowEngine } from '../../../src/engine/FlowEngine';
import { FlowErrorBoundary } from '../../../src/engine/FlowErrorBoundary';
import { getFlowConfigById } from '../../../src/lib/flowRegistry.js';

export const dynamic = 'force-dynamic';
// oxlint-disable-next-line react/only-export-components -- Next.js reads this route export.
export const metadata = { robots: { index: false, follow: false } };

export default async function EmbedPage({ params }) {
  const { flowId } = await params;
  const flow = getFlowConfigById(flowId);
  if (!flow) notFound();
  const { config } = flow;

  return (
    <main className="embed-flow" style={themeStyle(config)}>
      <h1>{config.branding.name}</h1>
      <FlowErrorBoundary key={flowId}><FlowEngine config={config} embedded /></FlowErrorBoundary>
    </main>
  );
}
