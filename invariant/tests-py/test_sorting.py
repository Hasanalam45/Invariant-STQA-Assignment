"""Properties of the merge sort."""

from collections import Counter

from hypothesis import given, strategies as st

from invariant import call, tracked

numbers = st.lists(st.integers(min_value=-1000, max_value=1000), max_size=50)


def sort(items):
    return call("sorting", {"items": items})["sorted"]


def show(items):
    return str(items)


@given(items=numbers)
@tracked(show=show)
def test_output_is_ordered(items):
    out = sort(items)
    assert all(a <= b for a, b in zip(out, out[1:])), f"out of order: {out}"


@given(items=numbers)
@tracked(show=show)
def test_same_length(items):
    out = sort(items)
    assert len(out) == len(items), f"{len(items)} items in, {len(out)} out: {out}"


@given(items=numbers)
@tracked(show=show)
def test_same_elements(items):
    out = sort(items)
    assert Counter(out) == Counter(items), f"elements changed: {out}"


@given(items=numbers)
@tracked(show=show)
def test_idempotent(items):
    once = sort(items)
    assert sort(once) == once, "sorting a sorted list changed it"
