"""Properties of the CSV row codec."""

import string

from hypothesis import given, strategies as st

from invariant import call, tracked

rows = st.lists(st.text(max_size=12), min_size=1, max_size=8)
plain_rows = st.lists(st.text(alphabet=string.ascii_letters + string.digits + " ._-", max_size=12), min_size=1, max_size=8)


def encode(fields):
    return call("csv", {"fields": fields})


def size(fields):
    return len(fields) + sum(len(f) for f in fields)


@given(fields=rows)
@tracked(size=size)
def test_round_trip(fields):
    decoded = encode(fields)["decoded"]
    assert decoded == fields, f"came back as {decoded!r}"


@given(fields=rows)
@tracked(size=size)
def test_field_count_preserved(fields):
    decoded = encode(fields)["decoded"]
    assert len(decoded) == len(fields), f"{len(fields)} fields in, {len(decoded)} out"


@given(fields=plain_rows)
@tracked(size=size)
def test_plain_fields_joined(fields):
    line = encode(fields)["line"]
    assert line == ",".join(fields), f"wrote {line!r}"
