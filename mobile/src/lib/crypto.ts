import * as ed from '@noble/ed25519';
import { sha512 } from '@noble/hashes/sha2.js';
import * as Crypto from 'expo-crypto';

ed.hashes.sha512 = sha512;
ed.hashes.sha512Async = async (message: Uint8Array) => sha512(message);

const PREFIX = 'zionx-approve-v1';

export type DeviceKey = {
  secretB64: string;
  publicB64: string;
};

function bytesToB64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function b64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export async function randomHex(bytes: number): Promise<string> {
  const raw = await Crypto.getRandomBytesAsync(bytes);
  return [...raw].map((item) => item.toString(16).padStart(2, '0')).join('');
}

export async function createDeviceKey(): Promise<DeviceKey> {
  const seed = await Crypto.getRandomBytesAsync(32);
  const { secretKey, publicKey } = ed.keygen(seed);
  return { secretB64: bytesToB64(secretKey), publicB64: bytesToB64(publicKey) };
}

export function approvalMessage(id: string, nonce: string, payloadHash: string): Uint8Array {
  return new TextEncoder().encode(`${PREFIX}|${id}|${nonce}|${payloadHash}`);
}

export function signApproval(secretB64: string, id: string, nonce: string, payloadHash: string): string {
  const signature = ed.sign(approvalMessage(id, nonce, payloadHash), b64ToBytes(secretB64));
  return bytesToB64(signature);
}

export function verifyApproval(
  publicB64: string,
  signatureB64: string,
  id: string,
  nonce: string,
  payloadHash: string,
): boolean {
  return ed.verify(b64ToBytes(signatureB64), approvalMessage(id, nonce, payloadHash), b64ToBytes(publicB64));
}

/** Match Python json.dumps(..., sort_keys=True, separators=(",", ":")) for the payloads we sign. */
export function canonicalJson(value: unknown): string {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('bad number');
    return Number.isInteger(value) ? value.toFixed(1) : JSON.stringify(value);
  }
  if (typeof value === 'string' || typeof value === 'boolean' || value === null) return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([left], [right]) =>
      left < right ? -1 : left > right ? 1 : 0,
    );
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(',')}}`;
  }
  throw new Error('unsupported value');
}

export async function payloadHash(payload: unknown): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, canonicalJson(payload));
}
