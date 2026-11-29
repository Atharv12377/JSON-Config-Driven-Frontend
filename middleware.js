import { NextResponse } from 'next/server';
import { logApiResponse } from './src/lib/apiLog.js';

export function middleware(request) {
  const password = process.env.ADMIN_PASSWORD;
  const authorization = request.headers.get('authorization') ?? '';
  if (password && /^Basic /i.test(authorization)) {
    try {
      const bytes = Uint8Array.from(atob(authorization.slice(6)), (character) => character.charCodeAt(0));
      if (new TextDecoder().decode(bytes) === `admin:${password}`) return NextResponse.next();
    } catch {
      // A malformed credential gets the same challenge as a missing one.
    }
  }

  const headers = { 'WWW-Authenticate': 'Basic realm="FlowEngine Admin", charset="UTF-8"', 'Cache-Control': 'no-store' };
  const response = NextResponse.json({ error: 'Admin password required.' }, { status: 401, headers });
  const route = request.nextUrl.pathname;
  return route.startsWith('/api/admin/') ? logApiResponse('/api/admin/:path*', response) : response;
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] };
