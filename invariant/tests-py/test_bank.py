"""Properties of the bank account system."""

from hypothesis import given, strategies as st

from invariant import call, tracked

ACCOUNTS = st.sampled_from(["A", "B", "C"])
AMOUNT = st.integers(min_value=1, max_value=100_000)  # 0.01 to 1,000.00 in cents

deposit = st.builds(lambda a, m: {"type": "deposit", "account": a, "amount": m}, ACCOUNTS, AMOUNT)
withdraw = st.builds(lambda a, m: {"type": "withdraw", "account": a, "amount": m}, ACCOUNTS, AMOUNT)
transfer = st.builds(lambda a, b, m: {"type": "transfer", "account": a, "to": b, "amount": m}, ACCOUNTS, ACCOUNTS, AMOUNT)
operations = st.lists(st.one_of(deposit, withdraw, transfer), max_size=30)


def fmt(op):
    money = f"{op['amount'] / 100:.2f}"
    if op["type"] == "transfer":
        return f"transfer({op['account']}→{op['to']}, {money})"
    return f"{op['type']}({op['account']}, {money})"


def show_ops(ops, **extra):
    text = "[" + ", ".join(fmt(o) for o in ops) + "]"
    for key, value in extra.items():
        text += f" + {key}=" + (show_ops(value) if isinstance(value, list) else f"{value / 100:.2f}")
    return text


def size_ops(**kwargs):
    return sum(len(v) for v in kwargs.values() if isinstance(v, list)) + (1 if "amount" in kwargs else 0)


def balances(ops):
    return {k: v for k, v in call("bank", {"ops": ops})["accounts"].items()}


@given(ops=operations)
@tracked(show=show_ops, size=size_ops)
def test_never_negative(ops):
    for account, state in balances(ops).items():
        assert state["balance"] >= 0, f"account {account} balance is {state['balance'] / 100:.2f}"


@given(ops=operations, amount=AMOUNT)
@tracked(show=show_ops, size=size_ops)
def test_deposit_withdraw_inverse(ops, amount):
    before = balances(ops).get("A", {"balance": 0})["balance"]
    extra = [{"type": "deposit", "account": "A", "amount": amount},
             {"type": "withdraw", "account": "A", "amount": amount}]
    after = balances(ops + extra)["A"]["balance"]
    assert after == before, f"balance moved from {before / 100:.2f} to {after / 100:.2f}"


@given(ops=operations)
@tracked(show=show_ops, size=size_ops)
def test_balance_matches_history(ops):
    for account, state in balances(ops).items():
        assert state["balance"] == sum(state["history"]), f"account {account} balance differs from its history"


@given(deposits=st.lists(deposit, max_size=10), transfers=st.lists(transfer, max_size=20))
@tracked(show=lambda deposits, transfers: show_ops(deposits, transfers=transfers), size=size_ops)
def test_transfers_conserve_money(deposits, transfers):
    before = sum(s["balance"] for s in balances(deposits).values())
    after = sum(s["balance"] for s in balances(deposits + transfers).values())
    assert after == before, f"total money changed from {before / 100:.2f} to {after / 100:.2f}"
