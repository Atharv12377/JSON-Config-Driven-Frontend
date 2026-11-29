import { NextResponse } from 'next/server';
import { withApiLog } from '../../../../../src/lib/apiLog.js';
import { unlinkSync } from 'node:fs';
import path from 'node:path';

export const runtime = 'nodejs';
const CONFIG_DIR = path.join(process.cwd(), 'src', 'configs');
import { PROTECTED_FLOWS } from '../../../../../src/lib/protectedFlows.js';

async function handleDELETE(_request, { params }) {
  const { flowId } = await params;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(flowId)) {
    return NextResponse.json({ error: 'Invalid flow ID.' }, { status: 400 });
  }
  if (PROTECTED_FLOWS.has(flowId)) {
    return NextResponse.json({ error: 'Starter demo flows are protected from deletion.' }, { status: 403 });
  }
  try {
    unlinkSync(path.join(CONFIG_DIR, `${flowId}.json`));
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error.code === 'ENOENT') return NextResponse.json({ error: 'Flow not found.' }, { status: 404 });
    return NextResponse.json({ error: 'Could not delete the flow.' }, { status: 500 });
  }
}

export const DELETE = withApiLog('/api/admin/flows/[flowId]', handleDELETE);
