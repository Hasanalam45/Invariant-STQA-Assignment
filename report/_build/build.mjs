// Renders content.mjs to report.html (printed to PDF by Edge) and report.docx.
// Usage: node build.mjs   (needs the docx package; see TOOLS below)
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { meta, blocks } from './content.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, '..');
const TOOLS = process.env.REPORT_TOOLS || 'D:/Claude-Temp/stqa-report-tools/';
const require = createRequire(TOOLS);
const D = require('docx');

// ---------- helpers
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const TOKEN = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;
function tokens(text) {
  return text.split(TOKEN).filter(Boolean).map((part) => {
    if (part.startsWith('**')) return { s: part.slice(2, -2), b: true };
    if (part.startsWith('`')) return { s: part.slice(1, -1), code: true };
    if (part.startsWith('*') && part.length > 2) return { s: part.slice(1, -1), i: true };
    return { s: part };
  });
}
const inlineHtml = (text) => tokens(text).map((t) =>
  t.code ? `<code>${esc(t.s)}</code>` : t.b ? `<strong>${esc(t.s)}</strong>` : t.i ? `<em>${esc(t.s)}</em>` : esc(t.s)).join('');
function pngSize(file) {
  const b = readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
const imgPath = (src) => path.resolve(HERE, src);
const headings = blocks.filter((b) => b.t === 'h1');

// ---------- tiny syntax highlighter for code blocks (HTML only)
const KW = {
  py: /\b(def|return|for|in|if|else|import|from|as|lambda|assert|None|True|False|not|and|or)\b/,
  js: /\b(const|let|import|from|return|test|for|of|if|else|new|await|async|true|false|null)\b/,
  sh: /^$/,
};
function highlight(code, lang) {
  const rules = [
    [/^(#[^\n]*|\/\/[^\n]*)/, 'c'],
    [/^(f?"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')/, 's'],
    [/^@\w+/, 'd'],
    [/^\b\d[\d_.]*\b/, 'n'],
  ];
  let out = '', rest = code;
  while (rest.length) {
    let hit = false;
    for (const [re, cls] of rules) {
      const m = rest.match(re);
      if (m && m[0]) { out += `<span class="${cls}">${esc(m[0])}</span>`; rest = rest.slice(m[0].length); hit = true; break; }
    }
    if (hit) continue;
    const w = rest.match(/^[A-Za-z_]\w*/);
    if (w) {
      const word = w[0];
      const kw = lang !== 'sh' && new RegExp(`^${KW[lang].source}$`).test(word);
      const fn = !kw && rest[word.length] === '(';
      out += kw ? `<span class="k">${word}</span>` : fn ? `<span class="f">${word}</span>` : word;
      rest = rest.slice(word.length);
      continue;
    }
    out += esc(rest[0]); rest = rest.slice(1);
  }
  return out;
}

// ---------- HTML
function html() {
  let fig = 0, body = '';
  for (const b of blocks) {
    switch (b.t) {
      case 'h1':
        body += `<h1${b.plain ? ' class="plain"' : ''} id="${slug(b.text)}">${b.num ? `<span class="n">${b.num}</span>` : ''}${esc(b.text)}</h1>`; break;
      case 'h2': body += `<h2><span class="n">${b.num}</span>${esc(b.text)}</h2>`; break;
      case 'p': body += `<p>${inlineHtml(b.text)}</p>`; break;
      case 'ul': case 'ol': body += `<${b.t}>${b.items.map((i) => `<li>${inlineHtml(i)}</li>`).join('')}</${b.t}>`; break;
      case 'kv': body += `<p class="kv">${b.rows.map(([k, v]) => `<strong>${k}:</strong> ${esc(v)}`).join('')}</p>`; break;
      case 'code': body += `<pre class="code"><span class="lang">${{ py: 'Python', js: 'JavaScript', sh: 'Shell' }[b.lang]}</span>${highlight(b.text, b.lang)}</pre>`; break;
      case 'table':
        body += `<figure class="tbl${b.small ? ' small' : ''}"><figcaption>${inlineHtml(b.caption)}</figcaption><table><colgroup>${b.widths.map((w) => `<col style="width:${w}%">`).join('')}</colgroup>`
          + `<thead><tr>${b.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>`
          + b.rows.map((r) => `<tr>${r.map((c) => `<td>${inlineHtml(c)}</td>`).join('')}</tr>`).join('')
          + `</tbody></table></figure>`;
        break;
      case 'fig': {
        fig++;
        const { w, h } = pngSize(imgPath(b.src));
        const tall = h / w > 0.8;
        body += `<figure class="fig${tall ? ' tall' : ''}"><img src="${b.src}" alt=""><figcaption>${inlineHtml(b.caption)}</figcaption></figure>`;
        break;
      }
      case 'toc':
        body += `<section class="toc"><h1 class="plain">Contents</h1><ol>${headings.filter((h) => h.text !== 'Abstract').map((h) =>
          `<li><span class="tn">${h.num || ''}</span><span class="tt">${esc(h.text)}</span>${subs(h).length ? `<span class="ts">${subs(h).map((s) => `${s.num}&nbsp;${esc(s.text)}`).join(' &nbsp;·&nbsp; ')}</span>` : ''}</li>`).join('')}</ol></section>`;
        break;
      case 'refs': body += `<ol class="refs">${b.items.map((i) => `<li>${inlineHtml(i)}</li>`).join('')}</ol>`; break;
    }
  }
  const css = readFileSync(path.join(HERE, 'report.css'), 'utf8').replace(/^\uFEFF/, '');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${meta.title} — STQA report</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&family=Noto+Sans+Linear+B&display=swap" rel="stylesheet">
<style>${css}</style></head><body>
<section class="cover">
  <div class="glow"></div><div class="grid"></div>
  <div class="brand"><span class="logo"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2.5-6 5 12 2.5-6h4"/></svg></span>Invariant</div>
  <div class="kicker">${esc(meta.course)} · ${esc(meta.topic)}</div>
  <h1 class="ct">Break your code<br><em>before users do.</em></h1>
  <p class="cs">${esc(meta.subtitle)}. Project report.</p>
  <div class="chips"><span>Next.js</span><span>Node.js · Express</span><span>Hypothesis</span><span>fast-check</span><span>20 properties</span><span>5 systems</span></div>
  <table class="meta">${meta.rows.map(([k, v]) => `<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('')}</table>
</section>
<main>${body}</main></body></html>`;
}
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
function subs(h) {
  const i = blocks.indexOf(h), out = [];
  for (let j = i + 1; j < blocks.length && blocks[j].t !== 'h1'; j++) if (blocks[j].t === 'h2') out.push(blocks[j]);
  return out;
}

// ---------- DOCX
const FONT = 'Calibri', MONO = 'Consolas', ACCENT = '5B4FD6', INK = '14151A', MUTED = '5B5E68';
const PAGE_W = 11906, MARGIN = 1300, CONTENT_W = PAGE_W - 2 * MARGIN; // A4, DXA
function runs(text, base = {}) {
  return tokens(text).map((t) => new D.TextRun({
    text: t.s, bold: t.b || base.bold, italics: t.i || base.italics,
    font: t.code ? MONO : base.font || FONT, size: t.code ? (base.size ? base.size - 2 : 19) : base.size,
    color: t.code ? ACCENT : base.color,
  }));
}
const border = { style: D.BorderStyle.SINGLE, size: 4, color: 'D9DAE0' };
const cellBorders = { top: border, bottom: border, left: border, right: border };
function table(b) {
  const total = b.widths.reduce((a, c) => a + c, 0);
  const cols = b.widths.map((w) => Math.floor((w / total) * CONTENT_W));
  cols[cols.length - 1] += CONTENT_W - cols.reduce((a, c) => a + c, 0);
  const size = b.small ? 17 : 19;
  const cell = (text, i, head) => new D.TableCell({
    width: { size: cols[i], type: D.WidthType.DXA }, borders: cellBorders,
    shading: head ? { fill: 'EFECFF', type: D.ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new D.Paragraph({ spacing: { before: 0, after: 0, line: 252 }, children: runs(text, { size, bold: head, color: head ? INK : undefined }) })],
  });
  return [
    new D.Paragraph({ style: 'Caption', alignment: D.AlignmentType.LEFT, keepNext: true, spacing: { before: 120, after: 80 }, children: runs(b.caption, { bold: true, color: INK, italics: false }) }),
    new D.Table({
      width: { size: CONTENT_W, type: D.WidthType.DXA }, columnWidths: cols,
      rows: [
        new D.TableRow({ tableHeader: true, children: b.head.map((h, i) => cell(h, i, true)) }),
        ...b.rows.map((r) => new D.TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, i, false)) })),
      ],
    }),
    new D.Paragraph({ spacing: { after: 120 }, children: [] }),
  ];
}
function image(b) {
  const file = imgPath(b.src);
  const { w, h } = pngSize(file);
  const maxW = 600, maxH = 560; // px at 96 dpi
  let dw = maxW, dh = Math.round((h / w) * maxW);
  if (dh > maxH) { dh = maxH; dw = Math.round((w / h) * maxH); }
  return [
    new D.Paragraph({ alignment: D.AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60 },
      children: [new D.ImageRun({ type: 'png', data: readFileSync(file), transformation: { width: dw, height: dh } })] }),
    new D.Paragraph({ style: 'Caption', children: runs(b.caption) }),
  ];
}
function code(b) {
  const lines = b.text.split('\n');
  return lines.map((line, i) => new D.Paragraph({
    shading: { fill: 'F4F3FA', type: D.ShadingType.CLEAR, color: 'auto' },
    spacing: { before: i === 0 ? 80 : 0, after: i === lines.length - 1 ? 160 : 0, line: 240 },
    indent: { left: 120, right: 120 },
    keepLines: true, keepNext: i < lines.length - 1,
    children: [new D.TextRun({ text: line || ' ', font: MONO, size: 17, color: '2B2D35' })],
  }));
}
function docx() {
  const kids = [];
  // cover
  kids.push(
    new D.Paragraph({ spacing: { before: 2200, after: 120 }, children: [new D.TextRun({ text: meta.course.toUpperCase(), font: FONT, size: 18, bold: true, color: ACCENT, characterSpacing: 20 })] }),
    new D.Paragraph({ spacing: { after: 120 }, children: [new D.TextRun({ text: meta.topic, font: FONT, size: 22, color: MUTED })] }),
    new D.Paragraph({ spacing: { before: 600, after: 120 }, children: [new D.TextRun({ text: meta.title, font: FONT, size: 72, bold: true, color: INK })] }),
    new D.Paragraph({ spacing: { after: 240 }, children: [new D.TextRun({ text: 'Break your code before users do.', font: 'Georgia', italics: true, size: 36, color: ACCENT })] }),
    new D.Paragraph({ spacing: { after: 900 }, children: [new D.TextRun({ text: meta.subtitle + '. Project report.', font: FONT, size: 24, color: MUTED })] }),
    new D.Table({
      width: { size: 6000, type: D.WidthType.DXA }, columnWidths: [2000, 4000],
      borders: D.TableBorders?.NONE,
      rows: meta.rows.map(([k, v]) => new D.TableRow({ children: [
        new D.TableCell({ width: { size: 2000, type: D.WidthType.DXA }, borders: { top: { style: D.BorderStyle.NONE }, left: { style: D.BorderStyle.NONE }, right: { style: D.BorderStyle.NONE }, bottom: border },
          margins: { top: 80, bottom: 80, left: 0, right: 100 }, children: [new D.Paragraph({ children: [new D.TextRun({ text: k, font: FONT, size: 20, color: MUTED })] })] }),
        new D.TableCell({ width: { size: 4000, type: D.WidthType.DXA }, borders: { top: { style: D.BorderStyle.NONE }, left: { style: D.BorderStyle.NONE }, right: { style: D.BorderStyle.NONE }, bottom: border },
          margins: { top: 80, bottom: 80, left: 100, right: 0 }, children: [new D.Paragraph({ children: [new D.TextRun({ text: v, font: FONT, size: 22, bold: true, color: INK })] })] }),
      ] })),
    }),
    new D.Paragraph({ children: [new D.PageBreak()] }),
  );
  let first = true;
  for (const b of blocks) {
    switch (b.t) {
      case 'h1':
        kids.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, pageBreakBefore: false,
          children: [new D.TextRun({ text: b.num ? `${b.num}   ` : '', color: ACCENT }), new D.TextRun(b.text)] }));
        first = false; break;
      case 'h2':
        kids.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_2, children: [new D.TextRun({ text: `${b.num}   `, color: ACCENT }), new D.TextRun(b.text)] })); break;
      case 'p': kids.push(new D.Paragraph({ children: runs(b.text) })); break;
      case 'kv': kids.push(new D.Paragraph({ children: b.rows.flatMap(([k, v]) => [new D.TextRun({ text: k + ': ', bold: true }), new D.TextRun({ text: v, color: MUTED })]) })); break;
      case 'ul': b.items.forEach((i) => kids.push(new D.Paragraph({ numbering: { reference: 'bullets', level: 0 }, spacing: { after: 60 }, children: runs(i) }))); break;
      case 'ol': {
        const ref = `steps-${kids.length}`; numbered.push(ref);
        b.items.forEach((i) => kids.push(new D.Paragraph({ numbering: { reference: ref, level: 0 }, spacing: { after: 60 }, children: runs(i) })));
        break;
      }
      case 'refs': {
        b.items.forEach((i, n) => kids.push(new D.Paragraph({ indent: { left: 560, hanging: 560 }, spacing: { after: 100 }, children: [new D.TextRun({ text: `[${n + 1}]\t`, color: ACCENT, bold: true }), ...runs(i)] })));
        break;
      }
      case 'code': kids.push(...code(b)); break;
      case 'table': kids.push(...table(b)); break;
      case 'fig': kids.push(...image(b)); break;
      case 'toc':
        kids.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new D.TextRun('Contents')] }));
        kids.push(new D.TableOfContents('Contents', { hyperlink: true, headingStyleRange: '1-2' }));
        kids.push(new D.Paragraph({ spacing: { before: 120 }, children: [new D.TextRun({ text: 'If the page numbers are missing, right-click the table and choose Update Field.', italics: true, size: 18, color: MUTED })] }));
        break;
    }
  }
  return kids;
}
const numbered = [];

async function main() {
  writeFileSync(path.join(OUT, '_build', 'report.html'), html());
  const children = docx();
  const doc = new D.Document({
    creator: 'Muhammad Hasan Alam', title: `${meta.title}: ${meta.subtitle}`, description: 'STQA project report',
    features: { updateFields: true },
    styles: {
      default: { document: { run: { font: FONT, size: 22, color: '2B2D35' }, paragraph: { spacing: { after: 140, line: 288 } } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { font: FONT, size: 36, bold: true, color: INK }, paragraph: { spacing: { before: 120, after: 240 }, keepNext: true, keepLines: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { font: FONT, size: 26, bold: true, color: INK }, paragraph: { spacing: { before: 300, after: 120 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
        { id: 'Caption', name: 'Caption', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { font: FONT, size: 18, italics: true, color: MUTED }, paragraph: { alignment: D.AlignmentType.CENTER, spacing: { before: 80, after: 240 } } },
      ],
    },
    numbering: { config: [
      { reference: 'bullets', levels: [{ level: 0, format: D.LevelFormat.BULLET, text: '•', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 560, hanging: 280 } } } }] },
      ...numbered.map((reference) => ({ reference, levels: [{ level: 0, format: D.LevelFormat.DECIMAL, text: '%1.', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 560, hanging: 320 } } } }] })),
    ] },
    sections: [{
      properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: 1300, bottom: 1300, left: MARGIN, right: MARGIN } }, titlePage: true },
      headers: { default: new D.Header({ children: [new D.Paragraph({ alignment: D.AlignmentType.RIGHT, children: [new D.TextRun({ text: 'Invariant · Property-based testing · STQA', size: 16, color: '9A9CA5' })] })] }) },
      footers: { default: new D.Footer({ children: [new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [new D.TextRun({ children: [D.PageNumber.CURRENT], size: 18, color: MUTED })] })] }) },
      children,
    }],
  });
  writeFileSync(path.join(OUT, 'Invariant-STQA-Report.docx'), await D.Packer.toBuffer(doc));
  console.log('ok: report.html + Invariant-STQA-Report.docx');
}
main();


