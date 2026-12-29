"""pytest hooks that tell the Express runner when each rule starts and ends."""

import re

from invariant import emit

# Hypothesis prints the final failing input as "Falsifying example: ..."
# (older versions) or "Failing test case: ..." (newer ones).
_FALSIFYING = re.compile(r"(?:Falsifying example|Failing test case):.*?\n\s*\)", re.S)


def _rule(nodeid):
    return nodeid.split("::")[-1].removeprefix("test_")


def pytest_runtest_logstart(nodeid, location):
    emit({"type": "rule_start", "rule": _rule(nodeid)})


def pytest_runtest_logreport(report):
    if report.when != "call" and not (report.when == "setup" and report.failed):
        return
    falsifying = ""
    error = ""
    if report.failed:
        text = report.longreprtext
        lines = [line[2:].rstrip() for line in text.splitlines() if line.startswith("E ")]
        body = "\n".join(lines)
        match = _FALSIFYING.search(body)
        falsifying = match.group(0).strip() if match else ""
        error = "\n".join(l.strip() for l in lines[:2] if not l.strip().startswith(("Failing test case", "Falsifying example")))
    emit({
        "type": "rule_done",
        "rule": _rule(report.nodeid),
        "outcome": report.outcome,
        "falsifying": falsifying,
        "error": error,
        "duration": round(report.duration, 3),
    })
