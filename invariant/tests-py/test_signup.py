"""Properties of the sign-up validator."""

import string

from hypothesis import given, strategies as st

from invariant import call, tracked

usernames = st.text(alphabet=string.ascii_letters + string.digits, min_size=3, max_size=20)
emails = st.builds(
    lambda local, domain, tld: f"{local}@{domain}.{tld}",
    st.text(alphabet=string.ascii_lowercase + string.digits, min_size=1, max_size=10),
    st.text(alphabet=string.ascii_lowercase, min_size=1, max_size=10),
    st.text(alphabet=string.ascii_lowercase, min_size=2, max_size=4),
)
strong_passwords = st.builds(
    lambda u, l, d, rest: u + l + d + rest,
    st.sampled_from(string.ascii_uppercase),
    st.sampled_from(string.ascii_lowercase),
    st.sampled_from(string.digits),
    st.text(alphabet=string.ascii_letters + string.digits, min_size=5, max_size=20),
)


def signup(**fields):
    return call("signup", fields)


@given(username=usernames, email=emails, password=strong_passwords)
@tracked()
def test_valid_signups_accepted(username, email, password):
    result = signup(username=username, email=email, password=password)
    assert result["ok"], f"rejected: {', '.join(result['errors'])}"


@given(password=st.text(max_size=7))
@tracked()
def test_short_passwords_rejected(password):
    result = signup(username="student", email="me@uni.edu", password=password)
    assert "password must be at least 8 characters" in result["errors"], "short password was not flagged"


@given(email=st.text(max_size=30).filter(lambda e: "@" not in e))
@tracked()
def test_bad_emails_rejected(email):
    result = signup(username="student", email=email, password="Str0ngPass")
    assert "email is not valid" in result["errors"], f"accepted {email!r} as an email"


@given(name=st.text(max_size=30))
@tracked()
def test_normalize_idempotent(name):
    once = call("signup", {"normalize": name})["username"]
    twice = call("signup", {"normalize": once})["username"]
    assert once == twice, f"{once!r} became {twice!r}"
