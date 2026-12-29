import { SYSTEMS, withCode } from '../_shared.js';

export function GET() {
  return Response.json(SYSTEMS.map(withCode));
}
