import * as LocalAuthentication from 'expo-local-authentication';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  createDeviceKey,
  payloadHash,
  signApproval,
  verifyApproval,
  type DeviceKey,
} from './lib/crypto';
import { readStored, writeStored } from './lib/storage';

export type TicketStatus = 'pending' | 'approved' | 'consumed' | 'rejected' | 'expired';

export type Ticket = {
  id: string;
  nonce: string;
  status: TicketStatus;
  rationale: string;
  targets: Record<string, number>;
  payloadHash: string;
  signature?: string;
  createdAt: string;
  expiresAt: string;
};

type AuditLine = { at: string; action: string };

type BookContextValue = {
  ready: boolean;
  error: string | null;
  biometric: boolean;
  device: DeviceKey | null;
  tickets: Ticket[];
  killSwitch: boolean;
  notice: string | null;
  audit: AuditLine[];
  approve: (id: string) => Promise<void>;
  reject: (id: string) => void;
  toggleKill: () => void;
};

const BookContext = createContext<BookContextValue | null>(null);
const BOOK_KEY = 'zionx.book.v3';
const DEVICE_KEY = 'zionx.device.v1';

function expired(ticket: Ticket, now = new Date()): boolean {
  return now.getTime() >= new Date(ticket.expiresAt).getTime();
}

export function BookProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [biometric, setBiometric] = useState(false);
  const [device, setDevice] = useState<DeviceKey | null>(null);
  // The paper snapshot has no orders. Do not restore an older local sample book.
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [killSwitch, setKillSwitch] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [audit, setAudit] = useState<AuditLine[]>([]);

  useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const hardware = await LocalAuthentication.hasHardwareAsync().catch(() => false);
        const enrolled = hardware ? await LocalAuthentication.isEnrolledAsync().catch(() => false) : false;
        if (!cancel) setBiometric(Boolean(hardware && enrolled));

        let storedDevice = await readStored(DEVICE_KEY);
        let parsedDevice: DeviceKey | null = storedDevice ? (JSON.parse(storedDevice) as DeviceKey) : null;
        if (!parsedDevice) {
          parsedDevice = await createDeviceKey();
          await writeStored(DEVICE_KEY, JSON.stringify(parsedDevice));
        }

        if (!cancel) {
          setDevice(parsedDevice);
          setReady(true);
        }
      } catch (err) {
        if (!cancel) setError(err instanceof Error ? err.message : 'The book did not open.');
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    writeStored(BOOK_KEY, JSON.stringify({ tickets, killSwitch, audit })).catch(() => undefined);
  }, [ready, tickets, killSwitch, audit]);

  const value = useMemo<BookContextValue>(
    () => ({
      ready,
      error,
      biometric,
      device,
      tickets,
      killSwitch,
      notice,
      audit,
      approve: async (id: string) => {
        const ticket = tickets.find((item) => item.id === id);
        if (!device || !ticket) return;
        if (killSwitch) {
          setNotice('The kill switch is on. Nothing can be signed. Live trading stays locked.');
          return;
        }
        if (ticket.status !== 'pending') {
          setNotice('Only a pending ticket can be signed.');
          return;
        }
        if (expired(ticket)) {
          setTickets((current) => current.map((item) => (item.id === id ? { ...item, status: 'expired' } : item)));
          setNotice('This ticket expired. Nothing was sent.');
          return;
        }
        if (biometric) {
          const result = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Sign the trade approval',
            cancelLabel: 'Cancel',
          });
          if (!result.success) {
            setNotice('Face ID was cancelled. The ticket is still pending.');
            return;
          }
        }
        const hash = await payloadHash({ id: ticket.id, rationale: ticket.rationale, targets: ticket.targets });
        const signature = signApproval(device.secretB64, ticket.id, ticket.nonce, hash);
        const valid = verifyApproval(device.publicB64, signature, ticket.id, ticket.nonce, hash);
        if (!valid) {
          setNotice('The signature did not verify. Nothing was approved.');
          return;
        }
        setTickets((current) =>
          current.map((item) => (item.id === id ? { ...item, status: 'approved', signature, payloadHash: hash } : item)),
        );
        setAudit((lines) => [{ at: new Date().toISOString(), action: `Signed ticket ${id}` }, ...lines].slice(0, 8));
        setNotice('Signed on this device only. No order was sent.');
      },
      reject: (id: string) => {
        const ticket = tickets.find((item) => item.id === id);
        if (!ticket || ticket.status !== 'pending') return;
        setTickets((current) => current.map((item) => (item.id === id ? { ...item, status: 'rejected' } : item)));
        setAudit((lines) => [{ at: new Date().toISOString(), action: `Rejected ticket ${id}` }, ...lines].slice(0, 8));
        setNotice('Rejected. No order was created.');
      },
      toggleKill: () => {
        setKillSwitch((current) => {
          const next = !current;
          setAudit((lines) =>
            [{ at: new Date().toISOString(), action: next ? 'Kill switch on' : 'Kill switch off' }, ...lines].slice(0, 8),
          );
          setNotice(
            next
              ? 'Kill switch on. This is a local control. Live trading stays locked.'
              : 'Kill switch off. Live trading stays locked.',
          );
          return next;
        });
      },
    }),
    [ready, error, biometric, device, tickets, killSwitch, notice, audit],
  );

  return <BookContext.Provider value={value}>{children}</BookContext.Provider>;
}

export function useBook(): BookContextValue {
  const value = useContext(BookContext);
  if (!value) throw new Error('BookProvider is missing');
  return value;
}
