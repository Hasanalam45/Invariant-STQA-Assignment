// Writes one HTML page per slide background; Edge renders each to a 1920x1080 PNG in assets/.
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'assets');
mkdirSync(OUT, { recursive: true });

const floor = (id) => `<linearGradient id="${id}" x1="0" y1="640" x2="0" y2="1080" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7C68FF" stop-opacity="0"/><stop offset="1" stop-color="#7C68FF" stop-opacity="0.45"/></linearGradient>`;
const floorPath = (id) => {
  let d = '';
  for (let bx = -1680; bx <= 3600; bx += 240) d += `M${(960 + (bx - 960) * (140 / 580)).toFixed(0)} 640L${bx} 1080`;
  for (const y of [640, 662, 690, 726, 772, 832, 910, 1010]) d += `M0 ${y}H1920`;
  return `<path d="${d}" stroke="url(#${id})" stroke-width="1.5" fill="none"/>`;
};
const glow = (id, opacity) => `<radialGradient id="${id}" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#7C68FF" stop-opacity="${opacity}"/><stop offset="0.45" stop-color="#7C68FF" stop-opacity="${opacity * 0.26}"/><stop offset="1" stop-color="#7C68FF" stop-opacity="0"/></radialGradient>`;

const BGS = {
  cover: { base: '#08090B', svg: `<defs>${glow('g', 0.55)}${floor('f')}</defs><circle cx="1500" cy="120" r="720" fill="url(#g)"/>${floorPath('f')}` },
  thanks: { base: '#08090B', svg: `<defs>${glow('g', 0.5)}${floor('f')}</defs><ellipse cx="960" cy="360" rx="820" ry="460" fill="url(#g)"/>${floorPath('f')}` },
  glowCenter: { base: '#08090B', svg: `<defs>${glow('g', 0.28)}</defs><ellipse cx="960" cy="640" rx="900" ry="380" fill="url(#g)"/>` },
  glowTopRight: { base: '#08090B', svg: `<defs>${glow('g', 0.35)}</defs><circle cx="1700" cy="80" r="600" fill="url(#g)"/>` },
  glowLeft: { base: '#08090B', svg: `<defs>${glow('g', 0.4)}</defs><ellipse cx="420" cy="520" rx="760" ry="520" fill="url(#g)"/>` },
  violet: { base: 'linear-gradient(140deg,#6A58F2 0%,#4636B8 100%)', svg: `<defs><radialGradient id="w" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FBFAFF" stop-opacity="0.22"/><stop offset="1" stop-color="#FBFAFF" stop-opacity="0"/></radialGradient></defs><circle cx="1640" cy="160" r="560" fill="url(#w)"/>` },
};

for (const [name, bg] of Object.entries(BGS)) {
  writeFileSync(path.join(OUT, `bg-${name}.html`), `<!DOCTYPE html><html><body style="margin:0;width:1920px;height:1080px;overflow:hidden;background:${bg.base}"><svg width="1920" height="1080" viewBox="0 0 1920 1080" style="display:block">${bg.svg}</svg></body></html>`);
}
console.log(Object.keys(BGS).join(' '));
