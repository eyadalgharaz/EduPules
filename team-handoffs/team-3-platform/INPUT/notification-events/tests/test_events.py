import json
import pathlib
import sys

import pytest

HERE = pathlib.Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1]))
from edupules_events import EventInvalid, validate_event  # noqa: E402
from edupules_events.registry import default_registry  # noqa: E402
from edupules_events.sources import ExampleEventSource, ExampleSourceForbidden, drain  # noqa: E402

EX = HERE.parents[1] / "examples"


def load(name):
    return json.loads((EX / name).read_text(encoding="utf-8"))


@pytest.mark.parametrize("name", sorted(p.name for p in EX.glob("event-*.json")))
def test_examples_valid(name):
    validate_event(load(name))


def test_every_subscribed_type_is_registered():
    reg = default_registry()
    assert set(reg.subscribed) <= set(reg.types())


def test_invalid_rejected():
    bad = load("invalid-event.json")
    bad.pop("_comment")
    with pytest.raises(EventInvalid):
        validate_event(bad)


def test_wrong_version_rejected():
    e = load("event-ai-risk-alert-raised.json")
    e["event_version"] = 2
    with pytest.raises(EventInvalid) as x:
        validate_event(e)
    assert x.value.code == "platform.event.unsupported_version"


def test_wrong_producer_rejected():
    e = load("event-academic-grade-published.json")
    e["producer"] = "team-2-ai"
    with pytest.raises(EventInvalid) as x:
        validate_event(e)
    assert x.value.code == "platform.event.wrong_producer"


def test_example_source_dev_only_and_drain():
    with pytest.raises(ExampleSourceForbidden):
        ExampleEventSource(environment="production")
    src = ExampleEventSource(environment="test")
    handled = []
    results = dict(drain(src, handled.append, validate_event))
    assert set(results.values()) == {"ok"} and len(handled) == 4
