import { NextResponse } from 'next/server';
import { withApiLog } from '../../../src/lib/apiLog.js';

export const dynamic = 'force-dynamic';
export const GET = withApiLog('/api/health', () => NextResponse.json({ status: 'ok' }));
