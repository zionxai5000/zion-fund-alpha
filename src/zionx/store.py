"""Local ledger. Same transition rules as the approval machine, enforced with a write lock.

Supabase is the hosted copy of this ledger. The migration lives in
supabase/migrations. This sqlite file is what mock mode and the tests use.
"""

from __future__ import annotations

import json
import sqlite3
import threading
from datetime import datetime, timezone
from pathlib import Path

from zionx.approval import (
    ApprovalError,
    ApprovalMachine,
    BadSignature,
    ExpiredTicket,
    IllegalTransition,
    Proposal,
    UnknownDevice,
    approval_message,
    hash_payload,
    verify_message,
)

DDL = """
create table if not exists device_keys (
  public_key text primary key,
  label text not null,
  registered_at text not null,
  revoked_at text
);
create table if not exists proposals (
  id text primary key,
  strategy text not null,
  status text not null,
  nonce text not null unique,
  nonce_used integer not null default 0,
  payload text not null,
  payload_hash text not null,
  rationale text not null,
  created_at text not null,
  expires_at text not null,
  approved_at text,
  consumed_at text,
  device_public_key text,
  signature text,
  version integer not null default 1
);
create table if not exists approval_submissions (
  id integer primary key autoincrement,
  proposal_id text not null,
  public_key text not null,
  signature text not null,
  nonce text not null,
  submitted_at text not null,
  foreign key (proposal_id) references proposals(id)
);
create table if not exists positions (
  symbol text primary key,
  qty real not null,
  avg_cost real not null,
  updated_at text not null
);
create table if not exists fills (
  id integer primary key autoincrement,
  proposal_id text,
  client_order_id text not null unique,
  broker_order_id text,
  symbol text not null,
  side text not null,
  qty real not null,
  limit_price real not null,
  fill_price real,
  status text not null,
  created_at text not null
);
create table if not exists equity_curve (
  as_of text not null,
  book text not null,
  equity real not null,
  primary key (as_of, book)
);
create table if not exists audit_log (
  id integer primary key autoincrement,
  at text not null,
  actor text not null,
  action text not null,
  detail text not null
);
create table if not exists risk_state (
  id integer primary key check (id = 1),
  peak_equity real not null,
  suspended integer not null default 0,
  kill_switch integer not null default 0,
  consecutive_rejects integer not null default 0,
  orders_today integer not null default 0,
  orders_today_on text,
  halt_reason text
);
create table if not exists push_tokens (
  token text primary key,
  registered_at text not null
);
"""


def _iso(moment: datetime) -> str:
    if moment.tzinfo is None:
        raise ValueError("datetime must be timezone-aware")
    return moment.astimezone(timezone.utc).isoformat()


def _parse(value: str) -> datetime:
    return datetime.fromisoformat(value)


class SqliteStore:
    def __init__(self, path: str | Path) -> None:
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._conn = sqlite3.connect(self.path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._conn.isolation_level = None
        self._conn.executescript(DDL)

    def close(self) -> None:
        self._conn.close()

    def audit(self, actor: str, action: str, detail: dict, now: datetime) -> None:
        self._conn.execute(
            "insert into audit_log (at, actor, action, detail) values (?, ?, ?, ?)",
            (_iso(now), actor, action, json.dumps(detail, sort_keys=True)),
        )
        self._commit()

    def register_device(self, public_key: str, label: str, now: datetime) -> None:
        self._conn.execute(
            """insert into device_keys (public_key, label, registered_at)
               values (?, ?, ?)
               on conflict(public_key) do update set revoked_at = null, label = excluded.label""",
            (public_key, label, _iso(now)),
        )
        self.audit("alex", "device_registered", {"label": label}, now)
        self._commit()

    def trusted_keys(self) -> set[str]:
        rows = self._conn.execute(
            "select public_key from device_keys where revoked_at is null"
        ).fetchall()
        return {row["public_key"] for row in rows}

    def create_proposal(
        self,
        payload: dict,
        strategy: str,
        rationale: str,
        now: datetime,
        actor: str = "runner",
    ) -> Proposal:
        if actor.lower() in {"llm", "ai", "assistant", "model", "agent"}:
            raise ApprovalError("the model never creates orders to be sent")
        from zionx.approval import approval_deadline
        import secrets
        import uuid

        created = now.astimezone(timezone.utc)
        proposal = Proposal(
            id=uuid.uuid4().hex,
            nonce=secrets.token_hex(16),
            payload=payload,
            payload_hash=hash_payload(payload),
            status="pending",
            created_at=created,
            expires_at=approval_deadline(now).astimezone(timezone.utc),
        )
        self.save_proposal(proposal, strategy, rationale)
        self.audit(actor, "proposal_created", {"id": proposal.id, "strategy": strategy}, now)
        return proposal

    def save_proposal(self, proposal: Proposal, strategy: str, rationale: str) -> None:
        self._conn.execute(
            """insert into proposals (
                 id, strategy, status, nonce, nonce_used, payload, payload_hash, rationale,
                 created_at, expires_at
               ) values (?, ?, ?, ?, 0, ?, ?, ?, ?, ?)""",
            (
                proposal.id,
                strategy,
                proposal.status,
                proposal.nonce,
                json.dumps(proposal.payload, sort_keys=True),
                proposal.payload_hash,
                rationale,
                _iso(proposal.created_at),
                _iso(proposal.expires_at),
            ),
        )
        self._commit()

    def read_proposal(self, proposal_id: str) -> Proposal:
        row = self._conn.execute("select * from proposals where id = ?", (proposal_id,)).fetchone()
        if row is None:
            raise IllegalTransition("unknown proposal")
        return Proposal(
            id=row["id"],
            nonce=row["nonce"],
            payload=json.loads(row["payload"]),
            payload_hash=row["payload_hash"],
            status=row["status"],
            created_at=_parse(row["created_at"]),
            expires_at=_parse(row["expires_at"]),
            nonce_used=bool(row["nonce_used"]),
            device_public_key=row["device_public_key"],
            signature=row["signature"],
            approved_at=_parse(row["approved_at"]) if row["approved_at"] else None,
            consumed_at=_parse(row["consumed_at"]) if row["consumed_at"] else None,
        )

    def submit_signature(
        self,
        proposal_id: str,
        public_key: str,
        signature: str,
        nonce: str,
        now: datetime,
    ) -> None:
        """The phone inserts a signature. It does not change the proposal status."""
        self._conn.execute(
            """insert into approval_submissions
               (proposal_id, public_key, signature, nonce, submitted_at)
               values (?, ?, ?, ?, ?)""",
            (proposal_id, public_key, signature, nonce, _iso(now)),
        )
        self.audit("alex", "signature_submitted", {"id": proposal_id}, now)
        self._commit()

    def verify_pending_signatures(self, now: datetime) -> list[str]:
        """Promote pending -> approved only when the signature matches the stored hash."""
        approved: list[str] = []
        rows = self._conn.execute(
            """select s.proposal_id, s.public_key, s.signature, s.nonce
               from approval_submissions s
               join proposals p on p.id = s.proposal_id
               where p.status = 'pending'
               order by s.id"""
        ).fetchall()
        for row in rows:
            try:
                self.approve_atomic(
                    row["proposal_id"],
                    row["nonce"],
                    row["signature"],
                    row["public_key"],
                    now,
                )
                approved.append(row["proposal_id"])
            except ApprovalError:
                continue
        return approved

    def approve_atomic(
        self,
        proposal_id: str,
        nonce: str,
        signature: str,
        public_key: str,
        now: datetime,
        actor: str = "alex",
    ) -> Proposal:
        if actor.lower() in {"llm", "ai", "assistant", "model", "agent"}:
            raise ApprovalError("the model never approves orders")
        if public_key not in self.trusted_keys():
            raise UnknownDevice("device key is not registered")
        with self._lock:
            self._conn.execute("begin immediate")
            try:
                row = self._conn.execute(
                    "select * from proposals where id = ?", (proposal_id,)
                ).fetchone()
                if row is None:
                    self._conn.rollback()
                    raise IllegalTransition("unknown proposal")
                if nonce != row["nonce"] or row["nonce_used"]:
                    self._conn.rollback()
                    raise IllegalTransition("nonce does not match or was already used")
                if _parse(row["expires_at"]) <= now.astimezone(timezone.utc):
                    self._conn.execute(
                        "update proposals set status = 'expired', version = version + 1 where id = ? and status = 'pending'",
                        (proposal_id,),
                    )
                    self._commit()
                    raise ExpiredTicket("ticket expired")
                message = approval_message(proposal_id, row["nonce"], row["payload_hash"])
                if row["payload_hash"] != hash_payload(json.loads(row["payload"])):
                    self._conn.rollback()
                    raise BadSignature("stored payload does not match its hash")
                if not verify_message(public_key, message, signature):
                    self._conn.execute(
                        "insert into audit_log (at, actor, action, detail) values (?, ?, ?, ?)",
                        (_iso(now), actor, "approval_rejected", json.dumps({"id": proposal_id})),
                    )
                    self._commit()
                    raise BadSignature("signature does not match the stored proposal")
                cursor = self._conn.execute(
                    """update proposals
                       set status = 'approved', nonce_used = 1, approved_at = ?,
                           device_public_key = ?, signature = ?, version = version + 1
                       where id = ? and status = 'pending' and nonce = ? and nonce_used = 0
                         and expires_at > ?""",
                    (_iso(now), public_key, signature, proposal_id, nonce, _iso(now)),
                )
                if cursor.rowcount != 1:
                    self._conn.rollback()
                    raise IllegalTransition("proposal was no longer pending")
                self._conn.execute(
                    "insert into audit_log (at, actor, action, detail) values (?, ?, ?, ?)",
                    (_iso(now), actor, "proposal_approved", json.dumps({"id": proposal_id})),
                )
                self._commit()
            except Exception:
                self._safe_rollback()
                raise
        return self.read_proposal(proposal_id)

    def _commit(self) -> None:
        if self._conn.in_transaction:
            self._conn.execute("commit")

    def _safe_rollback(self) -> None:
        if self._conn.in_transaction:
            self._conn.execute("rollback")

    def consume_atomic(self, proposal_id: str, now: datetime, actor: str = "runner") -> Proposal:
        if actor.lower() in {"llm", "ai", "assistant", "model", "agent"}:
            raise ApprovalError("the model never places orders")
        with self._lock:
            self._conn.execute("begin immediate")
            try:
                row = self._conn.execute(
                    "select status, expires_at from proposals where id = ?", (proposal_id,)
                ).fetchone()
                if row is None:
                    raise IllegalTransition("unknown proposal")
                if _parse(row["expires_at"]) <= now.astimezone(timezone.utc):
                    self._conn.execute(
                        """update proposals set status = 'expired', version = version + 1
                           where id = ? and status in ('pending', 'approved')""",
                        (proposal_id,),
                    )
                    self._commit()
                    raise ExpiredTicket("ticket expired")
                cursor = self._conn.execute(
                    """update proposals
                       set status = 'consumed', consumed_at = ?, version = version + 1
                       where id = ? and status = 'approved' and expires_at > ?""",
                    (_iso(now), proposal_id, _iso(now)),
                )
                if cursor.rowcount != 1:
                    self._conn.rollback()
                    raise IllegalTransition("only an approved ticket can be consumed")
                self._conn.execute(
                    "insert into audit_log (at, actor, action, detail) values (?, ?, ?, ?)",
                    (_iso(now), actor, "proposal_consumed", json.dumps({"id": proposal_id})),
                )
                self._commit()
            except Exception:
                self._safe_rollback()
                raise
        return self.read_proposal(proposal_id)

    def list_by_status(self, status: str) -> list[Proposal]:
        rows = self._conn.execute(
            "select id from proposals where status = ? order by created_at", (status,)
        ).fetchall()
        return [self.read_proposal(row["id"]) for row in rows]

    def record_fill(self, proposal_id: str, fill: dict, now: datetime) -> None:
        self._conn.execute(
            """insert into fills (
                 proposal_id, client_order_id, broker_order_id, symbol, side, qty,
                 limit_price, fill_price, status, created_at
               ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                proposal_id,
                fill["client_order_id"],
                fill.get("broker_order_id"),
                fill["symbol"],
                fill["side"],
                fill["qty"],
                fill["limit_price"],
                fill.get("fill_price"),
                fill["status"],
                _iso(now),
            ),
        )
        self._commit()

    def upsert_positions(self, quantities: dict[str, tuple[float, float]], now: datetime) -> None:
        self._conn.execute("delete from positions")
        for symbol, (qty, avg_cost) in quantities.items():
            if abs(qty) < 1e-8:
                continue
            self._conn.execute(
                "insert into positions (symbol, qty, avg_cost, updated_at) values (?, ?, ?, ?)",
                (symbol, qty, avg_cost, _iso(now)),
            )
        self._commit()

    def positions(self) -> dict[str, tuple[float, float]]:
        rows = self._conn.execute("select symbol, qty, avg_cost from positions").fetchall()
        return {row["symbol"]: (row["qty"], row["avg_cost"]) for row in rows}

    def record_equity(self, as_of: str, book: str, equity: float) -> None:
        self._conn.execute(
            """insert into equity_curve (as_of, book, equity) values (?, ?, ?)
               on conflict(as_of, book) do update set equity = excluded.equity""",
            (as_of, book, equity),
        )
        self._commit()


def machine_from_store_keys(store: SqliteStore) -> ApprovalMachine:
    machine = ApprovalMachine()
    for key in store.trusted_keys():
        machine.register_device(key)
    return machine
