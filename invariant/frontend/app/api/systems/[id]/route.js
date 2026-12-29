import { byId, withCode } from '../../_shared.js';

export async function GET(_req, { params }) {
  const { id } = await params;
  const s = byId(id);
  if (!s) return Response.json({ error: 'unknown system' }, { status: 404 });
  return Response.json(withCode(s));
}
