import type { NextFunction, Request, Response } from 'express';

/**
 * ProjectCreator writes to the local disk and runs build commands, so the API
 * must only be reachable from the user's own machine and own browser tabs.
 *
 * - Host check: rejects requests whose Host header is not a loopback name.
 *   This defeats DNS-rebinding attacks, where a malicious site points its own
 *   domain at 127.0.0.1 to bypass the browser's same-origin policy.
 * - Origin check: browsers send Origin on cross-site requests; only loopback
 *   origins (the Vite dev server / preview on localhost) are allowed, so a
 *   random website open in another tab cannot drive the API (CSRF).
 *
 * Network-level exposure is handled separately by binding the HTTP server to
 * 127.0.0.1 (see index.ts).
 */
const LOOPBACK_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

function hostnameOf(hostHeader: string): string {
  // "[::1]:4000" → "[::1]", "localhost:4000" → "localhost"
  if (hostHeader.startsWith('[')) {
    const end = hostHeader.indexOf(']');
    return end === -1 ? hostHeader : hostHeader.slice(0, end + 1);
  }
  return hostHeader.split(':')[0];
}

export function isLoopbackHost(hostHeader: string | undefined): boolean {
  if (!hostHeader) return false;
  return LOOPBACK_HOSTNAMES.has(hostnameOf(hostHeader.toLowerCase()));
}

export function isLoopbackOrigin(origin: string | undefined): boolean {
  if (!origin) return true; // same-origin navigations, curl, server-side tests
  try {
    const url = new URL(origin);
    return (url.protocol === 'http:' || url.protocol === 'https:') && isLoopbackHost(url.host);
  } catch {
    return false;
  }
}

export function localOnly(req: Request, res: Response, next: NextFunction): void {
  if (!isLoopbackHost(req.headers.host)) {
    res.status(403).json({ error: '僅允許從本機（localhost）存取 ProjectCreator 服務。' });
    return;
  }
  if (!isLoopbackOrigin(req.headers.origin)) {
    res.status(403).json({ error: '拒絕來自非本機網頁的請求。' });
    return;
  }
  next();
}
