// Shared by the API routes that run on Vercel (cloud mode). Locally the Express API is used instead.
import { SYSTEMS, byId, publicSystem } from '../../engine/systems/index.js';
import sources from '../../engine/python-sources.json';

export { SYSTEMS, byId };

export const withCode = (s) => ({
  ...publicSystem(s),
  rules: s.rules.map((r) => ({ ...r, code: sources[s.id]?.[r.id] ?? '' })),
});
