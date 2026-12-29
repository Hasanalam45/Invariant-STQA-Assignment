"""Shared helpers for the Hypothesis test suite.

- `call()` sends one input to the system under test through the Express API.
- `tracked` wraps a test body so every generated example, and every step
  Hypothesis takes while shrinking a failure, is reported to the Express
  runner as a JSON line on stdout. The dashboard draws these events live.
"""

import functools
import json
import os
import sys

import requests
from hypothesis import HealthCheck, Phase, settings

API = os.environ.get("INVARIANT_API", "http://localhost:4000")
BUG = os.environ.get("INVARIANT_BUG", "0") == "1"
EXAMPLES = int(os.environ.get("INVARIANT_EXAMPLES", "200"))
EMIT = os.environ.get("INVARIANT_EMIT", "0") == "1"

settings.register_profile(
    "invariant",
    max_examples=EXAMPLES,
    deadline=None,  # HTTP calls vary in speed; we test correctness, not latency
    database=None,  # every run starts fresh, so a seed always replays the same run
    phases=[Phase.explicit, Phase.reuse, Phase.generate, Phase.target, Phase.shrink],
    suppress_health_check=[HealthCheck.too_slow],
)
settings.load_profile("invariant")

_session = requests.Session()


def call(system, payload):
    """POST one input to the system under test and return its JSON answer."""
    response = _session.post(f"{API}/api/sut/{system}", json={"bug": BUG, **payload}, timeout=10)
    response.raise_for_status()
    return response.json()


def emit(event):
    if EMIT:
        # Leading newline: pytest may have printed a progress mark (. or F) without one.
        sys.stdout.write("\n@@EVENT " + json.dumps(event, ensure_ascii=False) + "\n")
        sys.stdout.flush()


def _short(value, limit=160):
    text = value if isinstance(value, str) else json.dumps(value, ensure_ascii=False)
    return text if len(text) <= limit else text[: limit - 1] + "…"


def _default_show(**kwargs):
    return ", ".join(f"{k}={_short(v)}" for k, v in kwargs.items())


def _default_size(**kwargs):
    return sum(len(v) for v in kwargs.values() if isinstance(v, (list, str, dict)))


_state = {}


def tracked(show=_default_show, size=_default_size):
    """Report each example this test sees.

    Before the first failure every call is a fresh example from the
    generate phase. After it, Hypothesis is shrinking: each new input that
    still fails is a smaller counterexample (a shrink step), and passing
    calls are shrink attempts that did not keep the failure.
    """

    def decorate(test):
        rule = test.__name__.removeprefix("test_")

        @functools.wraps(test)
        def wrapper(**kwargs):
            state = _state.setdefault(rule, {"failed": False, "last": None, "attempts": 0})
            text = _short(show(**kwargs), 240)
            n = size(**kwargs)
            try:
                test(**kwargs)
            except AssertionError as error:
                if not state["failed"]:
                    state["failed"] = True
                    emit({"type": "example", "rule": rule, "ok": False, "input": text, "size": n, "message": str(error)})
                elif text != state["last"]:
                    emit({"type": "shrink", "rule": rule, "input": text, "size": n, "message": str(error)})
                state["last"] = text
                raise
            if state["failed"]:
                state["attempts"] += 1
                if state["attempts"] % 20 == 0:
                    emit({"type": "shrink_attempts", "rule": rule, "attempts": state["attempts"]})
            else:
                emit({"type": "example", "rule": rule, "ok": True, "input": text, "size": n})

        return wrapper

    return decorate
