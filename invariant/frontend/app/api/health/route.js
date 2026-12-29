// Online there is no Python, so only the fast-check engine is available.
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ ok: true, cloud: true, python: { ok: false, version: null, command: 'not available online' } });
}
