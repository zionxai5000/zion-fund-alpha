"""Signed approvals. pending -> approved -> consumed, and nothing else.

The runner verifies a device signature. It does not hold a device private key,
and an actor named as a model cannot approve or consume.
"""

from __future__ import annotations

import base64
import hashlib
import json
import secrets
import threading
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey, Ed25519PublicKey

from zionx.calendar import approval_deadline
from zionx.config import APPROVAL_MESSAGE_PREFIX, MODEL_ACTORS


class ApprovalError(Exception):
    code = "approval_error"


class IllegalTransition(ApprovalError):
    code = "illegal_transition"


class BadSignature(ApprovalError):
    code = "bad_signature"


class ExpiredTicket(ApprovalError):
    code = "expired"


class UnknownDevice(ApprovalError):
    code = "unknown_device"


class ModelActorRefused(ApprovalError):
    code = "model_refused"


@dataclass
class Proposal:
    id: str
    nonce: str
    payload: dict
    payload_hash: str
    status: str
    created_at: datetime
    expires_at: datetime
    nonce_used: bool = False
    device_public_key: str | None = None
    signature: str | None = None
    approved_at: datetime | None = None
    consumed_at: datetime | None = None


@dataclass
class Audit:
    at: datetime
    actor: str
    action: str
    detail: dict


def canonical_payload(payload: dict) -> bytes:
    return json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()


def hash_payload(payload: dict) -> str:
    return hashlib.sha256(canonical_payload(payload)).hexdigest()


def approval_message(proposal_id: str, nonce: str, payload_hash: str) -> bytes:
    return f"{APPROVAL_MESSAGE_PREFIX}|{proposal_id}|{nonce}|{payload_hash}".encode()


def generate_device_key() -> tuple[str, str]:
    private = Ed25519PrivateKey.generate()
    public = private.public_key()
    private_raw = private.private_bytes(
        encoding=serialization.Encoding.Raw,
        format=serialization.PrivateFormat.Raw,
        encryption_algorithm=serialization.NoEncryption(),
    )
    public_raw = public.public_bytes(
        encoding=serialization.Encoding.Raw,
        format=serialization.PublicFormat.Raw,
    )
    return base64.b64encode(private_raw).decode(), base64.b64encode(public_raw).decode()


def sign_message(private_key_b64: str, message: bytes) -> str:
    key = Ed25519PrivateKey.from_private_bytes(base64.b64decode(private_key_b64))
    return base64.b64encode(key.sign(message)).decode()


def verify_message(public_key_b64: str, message: bytes, signature_b64: str) -> bool:
    try:
        key = Ed25519PublicKey.from_public_bytes(base64.b64decode(public_key_b64))
        key.verify(base64.b64decode(signature_b64), message)
        return True
    except (InvalidSignature, ValueError):
        return False


def _aware(moment: datetime) -> datetime:
    if moment.tzinfo is None:
        raise ValueError("datetime must be timezone-aware")
    return moment.astimezone(timezone.utc)


@dataclass
class ApprovalMachine:
    """In-memory state machine. The sqlite store uses the same transition rules."""

    trusted_keys: set[str] = field(default_factory=set)
    proposals: dict[str, Proposal] = field(default_factory=dict)
    audit: list[Audit] = field(default_factory=list)
    _lock: threading.Lock = field(default_factory=threading.Lock)

    def register_device(self, public_key_b64: str) -> None:
        Ed25519PublicKey.from_public_bytes(base64.b64decode(public_key_b64))
        self.trusted_keys.add(public_key_b64)

    def create(self, payload: dict, now: datetime, actor: str = "runner") -> Proposal:
        self._refuse_model(actor)
        created = _aware(now)
        proposal = Proposal(
            id=uuid.uuid4().hex,
            nonce=secrets.token_hex(16),
            payload=payload,
            payload_hash=hash_payload(payload),
            status="pending",
            created_at=created,
            expires_at=_aware(approval_deadline(now)),
        )
        with self._lock:
            self.proposals[proposal.id] = proposal
            self._audit(created, actor, "proposal_created", {"id": proposal.id})
        return proposal

    def approve(
        self,
        proposal_id: str,
        nonce: str,
        signature_b64: str,
        public_key_b64: str,
        now: datetime,
        actor: str = "alex",
    ) -> Proposal:
        self._refuse_model(actor)
        moment = _aware(now)
        with self._lock:
            proposal = self._get(proposal_id)
            self._expire_if_needed(proposal, moment, actor)
            if proposal.status != "pending":
                raise IllegalTransition(f"cannot approve from {proposal.status}")
            if proposal.nonce_used or proposal.nonce != nonce:
                raise IllegalTransition("nonce does not match or was already used")
            if public_key_b64 not in self.trusted_keys:
                raise UnknownDevice("device key is not registered")
            message = approval_message(proposal.id, proposal.nonce, proposal.payload_hash)
            if not verify_message(public_key_b64, message, signature_b64):
                self._audit(moment, actor, "approval_rejected", {"id": proposal.id, "reason": "bad_signature"})
                raise BadSignature("signature does not match the stored proposal")
            proposal.nonce_used = True
            proposal.status = "approved"
            proposal.device_public_key = public_key_b64
            proposal.signature = signature_b64
            proposal.approved_at = moment
            self._audit(moment, actor, "proposal_approved", {"id": proposal.id})
            return proposal

    def consume(self, proposal_id: str, now: datetime, actor: str = "runner") -> Proposal:
        self._refuse_model(actor)
        moment = _aware(now)
        with self._lock:
            proposal = self._get(proposal_id)
            self._expire_if_needed(proposal, moment, actor)
            if proposal.status != "approved":
                raise IllegalTransition(f"cannot consume from {proposal.status}")
            proposal.status = "consumed"
            proposal.consumed_at = moment
            self._audit(moment, actor, "proposal_consumed", {"id": proposal.id})
            return proposal

    def reject(self, proposal_id: str, now: datetime, actor: str = "alex") -> Proposal:
        self._refuse_model(actor)
        moment = _aware(now)
        with self._lock:
            proposal = self._get(proposal_id)
            if proposal.status != "pending":
                raise IllegalTransition(f"cannot reject from {proposal.status}")
            proposal.status = "rejected"
            self._audit(moment, actor, "proposal_rejected", {"id": proposal.id})
            return proposal

    def _expire_if_needed(self, proposal: Proposal, moment: datetime, actor: str) -> None:
        if proposal.status in {"pending", "approved"} and moment >= proposal.expires_at:
            proposal.status = "expired"
            self._audit(moment, actor, "proposal_expired", {"id": proposal.id})
            raise ExpiredTicket("ticket expired")

    def _get(self, proposal_id: str) -> Proposal:
        try:
            return self.proposals[proposal_id]
        except KeyError as exc:
            raise IllegalTransition("unknown proposal") from exc

    def _refuse_model(self, actor: str) -> None:
        if actor.lower() in MODEL_ACTORS:
            raise ModelActorRefused("the model never approves or places orders")

    def _audit(self, moment: datetime, actor: str, action: str, detail: dict) -> None:
        self.audit.append(Audit(moment, actor, action, detail))
