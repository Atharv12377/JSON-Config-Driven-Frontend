import { NextResponse } from 'next/server';
import { withApiLog } from '../../../../src/lib/apiLog.js';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { validateFlowConfig } from '../../../../src/lib/flowSchema.js';
import { getFlowConfigs } from '../../../../src/lib/flowRegistry.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const CONFIG_DIR = path.join(process.cwd(), 'src', 'configs');

async function handleGET() {
  try {
    return NextResponse.json({ flows: getFlowConfigs().map(({ id, config }) => ({ id, flowTitle: config.flowTitle, steps: config.steps.length })) });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function handlePOST(request) {
  try {
    const payload = await request.json();
    const config = validateFlowConfig(payload);
    const id = config.flowId;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
      return NextResponse.json({ error: 'Flow ID must use lowercase letters, numbers, and hyphens.' }, { status: 400 });
    }
    mkdirSync(CONFIG_DIR, { recursive: true });
    const destination = path.join(CONFIG_DIR, `${id}.json`);
    if (existsSync(destination)) {
      return NextResponse.json({ error: `A flow with ID "${id}" already exists. Choose a different flow name.` }, { status: 409 });
    }
    writeFileSync(destination, `${JSON.stringify(config, null, 2)}\n`, { flag: 'wx' });
    return NextResponse.json({ success: true, id, url: `/flow/${id}` }, { status: 201 });
  } catch (error) {
    const message = error?.issues?.map((issue) => `${issue.path.join('.') || 'configuration'}: ${issue.message}`).join('\n') || error.message || 'Unable to create this flow.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export const GET = withApiLog('/api/admin/flows', handleGET);

export const POST = withApiLog('/api/admin/flows', handlePOST);
