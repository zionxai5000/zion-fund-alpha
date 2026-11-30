import threading
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from zionx.approval import (
    ApprovalMachine,
    BadSignature,
    ExpiredTicket,
    IllegalTransition,
    ModelActorRefused,
    UnknownDevice,
    approval_message,
    generate_device_key,
    sign_message,
)
from zionx.calendar import approval_deadline
from zionx.store import SqliteStore

ET = ZoneInfo("America/New_York")


def clock(day: str, hour: int, minute: int = 0) -> datetime:
    year, month, day_number = (int(part) for part in day.split("-"))
    return datetime(year, month, day_number, hour, minute, tzinfo=ET)


def test_deadlines_end_at_the_next_close_and_never_past_24_hours():
    assert approval_deadline(clock("2026-12-01", 10)) == clock("2026-12-01", 16)
    assert approval_deadline(clock("2026-12-01", 17)) == clock("2026-12-02", 16)
    friday = clock("2026-12-04", 17)
    assert approval_deadline(friday) == friday + timedelta(hours=24)


def test_pending_approved_consumed_and_the_refusals():
    machine = ApprovalMachine()
    private, public = generate_device_key()
    machine.register_device(public)
    now = clock("2026-12-01", 17)
    proposal = machine.create({"targets": {"SPY": 1.0}}, now)
    assert proposal.status == "pending"
    message = approval_message(proposal.id, proposal.nonce, proposal.payload_hash)

    with pytest.raises(BadSignature):
        machine.approve(proposal.id, proposal.nonce, sign_message(private, b"other"), public, now)
    assert machine.proposals[proposal.id].status == "pending"

    with pytest.raises(UnknownDevice):
        other_private, other_public = generate_device_key()
        machine.approve(
            proposal.id,
            proposal.nonce,
            sign_message(other_private, message),
            other_public,
            now,
        )

    with pytest.raises(IllegalTransition):
        machine.consume(proposal.id, now)

    approved = machine.approve(proposal.id, proposal.nonce, sign_message(private, message), public, now)
    assert approved.status == "approved"
    with pytest.raises(IllegalTransition):
        machine.approve(proposal.id, proposal.nonce, sign_message(private, message), public, now)

    consumed = machine.consume(proposal.id, now + timedelta(minutes=1))
    assert consumed.status == "consumed"
    with pytest.raises(IllegalTransition):
        machine.consume(proposal.id, now + timedelta(minutes=2))


def test_expiry_model_actor_and_a_single_winner():
    machine = ApprovalMachine()
    private, public = generate_device_key()
    machine.register_device(public)
    created = clock("2026-12-01", 17)
    proposal = machine.create({"targets": {"BIL": 1.0}}, created)
    message = approval_message(proposal.id, proposal.nonce, proposal.payload_hash)
    signature = sign_message(private, message)
    with pytest.raises(ExpiredTicket):
        machine.approve(proposal.id, proposal.nonce, signature, public, created + timedelta(hours=25))
    assert machine.proposals[proposal.id].status == "expired"

    with pytest.raises(ModelActorRefused):
        machine.create({"targets": {"SPY": 1.0}}, created, actor="llm")
    with pytest.raises(ModelActorRefused):
        machine.approve(proposal.id, proposal.nonce, signature, public, created, actor="assistant")

    fresh = ApprovalMachine()
    fresh.register_device(public)
    ticket = fresh.create({"targets": {"SPY": 1.0}}, created)
    signed = sign_message(
        private, approval_message(ticket.id, ticket.nonce, ticket.payload_hash)
    )
    barrier = threading.Barrier(2)
    results = []

    def attempt():
        barrier.wait()
        try:
            fresh.approve(ticket.id, ticket.nonce, signed, public, created)
            results.append("ok")
        except IllegalTransition:
            results.append("no")

    threads = [threading.Thread(target=attempt) for _ in range(2)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert results.count("ok") == 1
    assert fresh.proposals[ticket.id].status == "approved"


def test_sqlite_approval_is_atomic_and_consume_requires_approved(tmp_path):
    store = SqliteStore(tmp_path / "book.sqlite")
    private, public = generate_device_key()
    now = clock("2026-12-01", 17)
    store.register_device(public, "iphone", now)
    proposal = store.create_proposal({"targets": {"SPY": 1.0}, "purpose": "strategy"}, "A", "above the average", now)
    signature = sign_message(
        private, approval_message(proposal.id, proposal.nonce, proposal.payload_hash)
    )
    with pytest.raises(IllegalTransition):
        store.consume_atomic(proposal.id, now)

    barrier = threading.Barrier(2)
    results = []

    def attempt():
        barrier.wait()
        try:
            store.approve_atomic(proposal.id, proposal.nonce, signature, public, now)
            results.append("ok")
        except IllegalTransition:
            results.append("no")

    threads = [threading.Thread(target=attempt) for _ in range(2)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert sorted(results) == ["no", "ok"]
    assert store.read_proposal(proposal.id).status == "approved"
    store.consume_atomic(proposal.id, now + timedelta(minutes=5))
    assert store.read_proposal(proposal.id).status == "consumed"
    with pytest.raises(IllegalTransition):
        store.consume_atomic(proposal.id, now + timedelta(minutes=6))
