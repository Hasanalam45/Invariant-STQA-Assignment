// Bank account system. All money is in integer cents, so there are no
// floating-point rounding problems hiding the real bugs.
//
// Injected bug: the "insufficient funds" check compares the amount with the
// largest deposit the account ever received instead of its current balance.
// A single withdrawal never shows it; it takes a deposit followed by two
// withdrawals, which is exactly the kind of sequence hand-written tests miss.

export function createBank({ bug = false } = {}) {
  const accounts = new Map();

  const account = (id) => {
    if (!accounts.has(id)) accounts.set(id, { balance: 0, history: [] });
    return accounts.get(id);
  };

  const validAmount = (amount) => Number.isInteger(amount) && amount > 0;

  function deposit(id, amount) {
    if (!validAmount(amount)) return { ok: false, error: 'invalid amount' };
    const acc = account(id);
    acc.balance += amount;
    acc.history.push(amount);
    return { ok: true };
  }

  function withdraw(id, amount) {
    if (!validAmount(amount)) return { ok: false, error: 'invalid amount' };
    const acc = account(id);
    // Correct rule: you may withdraw at most what you have.
    const limit = bug ? Math.max(0, ...acc.history) : acc.balance;
    if (amount > limit) return { ok: false, error: 'insufficient funds' };
    acc.balance -= amount;
    acc.history.push(-amount);
    return { ok: true };
  }

  function transfer(from, to, amount) {
    if (from === to) return { ok: false, error: 'same account' };
    const out = withdraw(from, amount);
    if (!out.ok) return out;
    deposit(to, amount);
    return { ok: true };
  }

  function apply(op) {
    switch (op.type) {
      case 'deposit': return deposit(op.account, op.amount);
      case 'withdraw': return withdraw(op.account, op.amount);
      case 'transfer': return transfer(op.account, op.to, op.amount);
      default: return { ok: false, error: `unknown operation ${op.type}` };
    }
  }

  function snapshot() {
    const out = {};
    for (const [id, acc] of accounts) out[id] = { balance: acc.balance, history: [...acc.history] };
    return out;
  }

  return { deposit, withdraw, transfer, apply, snapshot };
}

// API entry point: run a list of operations on a fresh bank.
export function run({ ops = [] } = {}, { bug = false } = {}) {
  const bank = createBank({ bug });
  const results = ops.map((op) => bank.apply(op));
  return { results, accounts: bank.snapshot() };
}
