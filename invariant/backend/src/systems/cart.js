// Shopping cart system. Prices are integer cents.
//
// Coupons: SAVE10 = 10% off, FLAT20 = 20.00 off.
// Injected bug: the FLAT20 discount is not capped at the subtotal, so a
// small cart can end up with a negative total.

export const COUPONS = {
  SAVE10: { kind: 'percent', value: 10 },
  FLAT20: { kind: 'flat', value: 2000 },
};

export function createCart({ bug = false } = {}) {
  const lines = new Map(); // sku -> { price, qty }
  let coupon = null;

  function add(sku, price, qty) {
    if (!Number.isInteger(price) || price < 0 || !Number.isInteger(qty) || qty <= 0) {
      return { ok: false, error: 'invalid line' };
    }
    const line = lines.get(sku);
    if (line) line.qty += qty;
    else lines.set(sku, { price, qty });
    return { ok: true };
  }

  function remove(sku, qty) {
    const line = lines.get(sku);
    if (!line || !Number.isInteger(qty) || qty <= 0) return { ok: false, error: 'not in cart' };
    line.qty -= qty;
    if (line.qty <= 0) lines.delete(sku);
    return { ok: true };
  }

  function applyCoupon(code) {
    if (code == null) { coupon = null; return { ok: true }; }
    if (!COUPONS[code]) return { ok: false, error: 'unknown coupon' };
    coupon = code;
    return { ok: true };
  }

  const subtotal = () => [...lines.values()].reduce((sum, l) => sum + l.price * l.qty, 0);

  function discount() {
    if (!coupon) return 0;
    const c = COUPONS[coupon];
    const sub = subtotal();
    if (c.kind === 'percent') return Math.floor((sub * c.value) / 100);
    return bug ? c.value : Math.min(c.value, sub);
  }

  const total = () => subtotal() - discount();

  function snapshot() {
    return {
      lines: Object.fromEntries([...lines].map(([sku, l]) => [sku, { ...l }])),
      coupon,
      subtotal: subtotal(),
      discount: discount(),
      total: total(),
    };
  }

  return { add, remove, applyCoupon, subtotal, discount, total, snapshot };
}

export function run({ actions = [], coupon = null } = {}, { bug = false } = {}) {
  const cart = createCart({ bug });
  const results = actions.map((a) =>
    a.type === 'add' ? cart.add(a.sku, a.price, a.qty)
      : a.type === 'remove' ? cart.remove(a.sku, a.qty)
        : { ok: false, error: `unknown action ${a.type}` });
  cart.applyCoupon(coupon);
  return { results, ...cart.snapshot() };
}
