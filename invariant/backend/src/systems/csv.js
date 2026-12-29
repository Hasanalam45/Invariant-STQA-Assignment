// CSV row codec: turn a list of text fields into one CSV line and back.
//
// Correct rule (RFC 4180): wrap a field in double quotes when it contains a
// comma, a double quote, or a line break, and write each quote inside it twice.
// Injected bug: only fields with a comma get quoted, and quotes are never
// doubled, so a field that contains " does not survive the round trip.

const NEEDS_QUOTES = /[",\r\n]/;

export function encodeRow(fields, { bug = false } = {}) {
  return fields
    .map((f) => {
      if (bug) return f.includes(',') ? `"${f}"` : f;
      return NEEDS_QUOTES.test(f) ? `"${f.replace(/"/g, '""')}"` : f;
    })
    .join(',');
}

export function decodeRow(line) {
  const fields = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') { field += '"'; i += 1; }
        else quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"' && field === '') {
      quoted = true;
    } else if (ch === ',') {
      fields.push(field);
      field = '';
    } else {
      field += ch;
    }
  }
  fields.push(field);
  return fields;
}

export function run({ fields = [], line } = {}, { bug = false } = {}) {
  if (typeof line === 'string') return { fields: decodeRow(line) };
  const encoded = encodeRow(fields, { bug });
  return { line: encoded, decoded: decodeRow(encoded) };
}
