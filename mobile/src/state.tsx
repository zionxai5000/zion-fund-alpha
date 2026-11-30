import * as LocalAuthentication from 'expo-local-authentication';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { practiceIdeas } from './practice';
import report from './data/backtest.json';
import {
  createDeviceKey,
  payloadHash,
  randomHex,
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

export type Holding = {
  symbol: string;
  qty: number;
  avgCost: number;
};

type AuditLine = { at: string; action: string };

type BookContextValue = {
  ready: boolean;
  error: string | null;
  biometric: boolean;
  device: DeviceKey | null;
  tickets: Ticket[];
  holding: Holding | null;
  killSwitch: boolean;
  notice: string | null;
  audit: AuditLine[];
  approve: (id: string) => Promise<void>;
  reject: (id: string) => void;
  simulateRunner: () => void;
  toggleKill: () => void;
  fileFreshSample: () => Promise<void>;
};

const BookContext = createContext<BookContextValue | null>(null);
const BOOK_KEY = 'zionx.book.v2';
const DEVICE_KEY = 'zionx.device.v1';
const SAMPLE_EQUITY = 100_000;

const signal = report.latest_strategy_a;

function rationaleForSignal(): string {
  return `Sample ticket for the ${signal.signal_date} month-end. SPY closed at ${signal.close.toFixed(
    2,
  )} and its 200-day average was ${signal.sma_200.toFixed(2)}, so Strategy A holds ${signal.symbol}. This phone cannot send the order.`;
}

async function makeTicket(): Promise<Ticket> {
  const targets =
    signal.symbol === 'SPY'
      ? { BIL: 0, SPY: 1 }
      : { BIL: 1, SPY: 0 };
  const payload = {
    purpose: 'strategy',
    rationale: rationaleForSignal(),
    strategy: 'A',
    targets,
  };
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + 20 * 60 * 60 * 1000);
  return {
    id: await randomHex(16),
    nonce: await randomHex(16),
    status: 'pending',
    rationale: payload.rationale,
    targets,
    payloadHash: await payloadHash(payload),
    createdAt: createdAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };
}

function expired(ticket: Ticket, now = new Date()): boolean {
  return now.getTime() >= new Date(ticket.expiresAt).getTime();
}

export function BookProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [biometric, setBiometric] = useState(false);
  const [device, setDevice] = useState<DeviceKey | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>(() =>
    practiceIdeas.map((idea) => ({
      id: idea.id,
      nonce: idea.id,
      status: 'pending' as const,
      rationale: idea.rationale,
      targets: { [idea.symbol]: idea.side === 'buy' ? 1 : 0 },
      payloadHash: 'practice',
      createdAt: '2026-11-27T21:30:00.000Z',
      expiresAt: idea.expiresAt,
    })),
  );
  const [holding, setHolding] = useState<Holding | null>(null);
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
        if (!cancel) setError(err instanceof Error ? err.message : 'The book failed to open.');
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    writeStored(
      BOOK_KEY,
      JSON.stringify({ tickets, killSwitch, audit }),
    ).catch(() => undefined);
  }, [ready, tickets, killSwitch, audit]);

  const value = useMemo<BookContextValue>(
    () => ({
      ready,
      error,
      biometric,
      device,
      tickets,
      holding,
      killSwitch,
      notice,
      audit,
      approve: async (id: string) => {
        const ticket = tickets.find((item) => item.id === id);
        if (!device || !ticket) return;
        if (killSwitch) {
          setNotice('The kill switch is on. Nothing can be signed.');
          return;
        }
        if (ticket.status !== 'pending') {
          setNotice('Only a pending ticket can be signed.');
          return;
        }
        if (expired(ticket)) {
          setTickets((current) => current.map((item) => (item.id === id ? { ...item, status: 'expired' } : item)));
          setNotice('This ticket expired. It was practice data, and nothing was sent.');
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
        setAudit((lines) => [{ at: new Date().toISOString(), action: `Signed practice ticket ${id}` }, ...lines].slice(0, 8));
        setNotice('Signed in the browser only. No broker was contacted.');
      },
      reject: (id: string) => {
        const ticket = tickets.find((item) => item.id === id);
        if (!ticket || ticket.status !== 'pending') return;
        setTickets((current) => current.map((item) => (item.id === id ? { ...item, status: 'rejected' } : item)));
        setAudit((lines) => [{ at: new Date().toISOString(), action: `Rejected practice ticket ${id}` }, ...lines].slice(0, 8));
        setNotice('Rejected. No order was created.');
      },
      simulateRunner: () => {
        const ticket = tickets.find((item) => item.status === 'approved');
        if (killSwitch) {
          setNotice('The kill switch blocks the runner, including this preview.');
          return;
        }
        if (!ticket) {
          setNotice('The runner will not touch a ticket that is not approved.');
          return;
        }
        if (expired(ticket)) {
          setTickets((current) =>
            current.map((item) => (item.id === ticket.id ? { ...item, status: 'expired' } : item)),
          );
          setNotice('The approval expired before the session.');
          return;
        }
        setTickets((current) =>
          current.map((item) => (item.id === ticket.id ? { ...item, status: 'consumed' } : item)),
        );
        setAudit((lines) =>
          [{ at: new Date().toISOString(), action: 'Practice runner consumed a ticket. No broker was called.' }, ...lines].slice(0, 8),
        );
        setNotice('Practice only. No broker was contacted.');
      },
      toggleKill: () => {
        setKillSwitch((current) => {
          const next = !current;
          setAudit((lines) =>
            [{ at: new Date().toISOString(), action: next ? 'Kill switch on' : 'Kill switch off' }, ...lines].slice(0, 8),
          );
          setNotice(next ? 'Kill switch on. New signatures and the mock runner are blocked.' : 'Kill switch off.');
          return next;
        });
      },
      fileFreshSample: async () => {
        const fresh = await makeTicket();
        setTickets((current) => [...current, fresh]);
        setNotice('A new practice ticket is waiting. Nothing was sent.');
        setAudit((lines) => [{ at: fresh.createdAt, action: 'Fresh sample ticket filed' }, ...lines].slice(0, 8));
      },
    }),
    [ready, error, biometric, device, tickets, holding, killSwitch, notice, audit],
  );

  return <BookContext.Provider value={value}>{children}</BookContext.Provider>;
}

export function useBook(): BookContextValue {
  const value = useContext(BookContext);
  if (!value) throw new Error('BookProvider is missing');
  return value;
}

export const sampleEquity = SAMPLE_EQUITY;
export const latestSignal = signal;
