// Sorting system: a hand-written merge sort.
//
// Injected bug: when the two halves hold equal values, the merge keeps
// only one of them, so duplicates silently disappear.

export function mergeSort(items, { bug = false } = {}) {
  if (items.length <= 1) return [...items];
  const mid = Math.floor(items.length / 2);
  const left = mergeSort(items.slice(0, mid), { bug });
  const right = mergeSort(items.slice(mid), { bug });

  const out = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (bug && left[i] === right[j]) {
      out.push(left[i]);
      i += 1;
      j += 1;
    } else if (left[i] <= right[j]) {
      out.push(left[i]);
      i += 1;
    } else {
      out.push(right[j]);
      j += 1;
    }
  }
  while (i < left.length) out.push(left[i++]);
  while (j < right.length) out.push(right[j++]);
  return out;
}

export function run({ items = [] } = {}, { bug = false } = {}) {
  return { sorted: mergeSort(items, { bug }) };
}
