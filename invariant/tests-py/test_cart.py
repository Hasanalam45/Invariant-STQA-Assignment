"""Properties of the shopping cart system."""

from hypothesis import given, strategies as st

from invariant import call, tracked

PRICES = {"apple": 120, "bread": 250, "milk": 99, "coffee": 1299, "cheese": 675}
SKU = st.sampled_from(sorted(PRICES))
QTY = st.integers(min_value=1, max_value=5)
COUPON = st.sampled_from([None, "SAVE10", "FLAT20"])

add = st.builds(lambda s, q: {"type": "add", "sku": s, "price": PRICES[s], "qty": q}, SKU, QTY)
remove = st.builds(lambda s, q: {"type": "remove", "sku": s, "qty": q}, SKU, QTY)
actions = st.lists(st.one_of(add, remove), max_size=12)


def fmt(a):
    return f"{a['type']}({a['sku']}×{a['qty']})"


def show(actions=(), coupon=None, item=None, **_):
    text = "[" + ", ".join(fmt(a) for a in actions) + "]"
    if item:
        text += f" + item={fmt(item)}"
    return text + (f" coupon={coupon}" if coupon else "")


def size(actions=(), coupon=None, item=None, **_):
    return len(actions) + (1 if coupon else 0) + (1 if item else 0)


def cart(actions, coupon=None):
    return call("cart", {"actions": list(actions), "coupon": coupon})


def money(cents):
    return f"{cents / 100:.2f}"


@given(actions=actions, coupon=COUPON)
@tracked(show=show, size=size)
def test_total_never_negative(actions, coupon):
    total = cart(actions, coupon)["total"]
    assert total >= 0, f"total is {money(total)}"


@given(actions=actions, coupon=COUPON)
@tracked(show=show, size=size)
def test_discount_within_subtotal(actions, coupon):
    result = cart(actions, coupon)
    assert result["discount"] <= result["subtotal"], (
        f"discount {money(result['discount'])} is more than subtotal {money(result['subtotal'])}")


@given(actions=actions)
@tracked(show=show, size=size)
def test_subtotal_is_sum_of_lines(actions):
    # A tiny model of the cart, written independently of the real one.
    counts = {}
    for a in actions:
        if a["type"] == "add":
            counts[a["sku"]] = counts.get(a["sku"], 0) + a["qty"]
        elif a["sku"] in counts:
            counts[a["sku"]] -= a["qty"]
            if counts[a["sku"]] <= 0:
                del counts[a["sku"]]
    expected = sum(PRICES[s] * q for s, q in counts.items())
    actual = cart(actions)["subtotal"]
    assert actual == expected, f"subtotal {money(actual)}, model says {money(expected)}"


@given(actions=actions, coupon=COUPON, item=add)
@tracked(show=show, size=size)
def test_add_remove_inverse(actions, coupon, item):
    before = cart(actions, coupon)["total"]
    undo = {"type": "remove", "sku": item["sku"], "qty": item["qty"]}
    after = cart(list(actions) + [item, undo], coupon)["total"]
    assert after == before, f"total moved from {money(before)} to {money(after)}"


@given(actions=st.lists(add, max_size=12), coupon=COUPON)
@tracked(show=show, size=size)
def test_order_does_not_matter(actions, coupon):
    forward = cart(actions, coupon)["total"]
    backward = cart(list(reversed(actions)), coupon)["total"]
    assert forward == backward, f"{money(forward)} one way, {money(backward)} the other"
