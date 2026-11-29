import { NextResponse } from 'next/server';
import { withApiLog } from '../../../src/lib/apiLog.js';
import { checkDb } from '../../../src/lib/db.js';

export const dynamic = 'force-dynamic';
export const GET = withApiLog('/api/health', async () => {
  await checkDb();
  return NextResponse.json({ status: 'ok', mongodb: 'up' });
});
