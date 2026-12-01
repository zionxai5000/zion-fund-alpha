import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { readStored, writeStored } from '../lib/storage';

export type Depth = 'new' | 'basics';

type Model = {
  welcomeSeen: boolean;
  depth: Depth | null;
  read: number[];
  known: number[];
  pinnedSeen: number[];
};

type LearnApi = {
  ready: boolean;
  welcomeSeen: boolean;
  depth: Depth;
  chosen: Depth | null;
  read: number[];
  known: number[];
  pinnedSeen: number[];
  readCount: number;
  dismissWelcome: () => void;
  setDepth: (depth: Depth) => void;
  markRead: (n: number) => void;
  markKnown: (n: number) => void;
  markPinned: (n: number) => void;
  skipPartOne: () => void;
  canSkipPartOne: boolean;
  resetRead: () => void;
};

const KEY = 'zionx.learn.v1';
const EMPTY: Model = { welcomeSeen: false, depth: null, read: [], known: [], pinnedSeen: [] };
const PINNED_GATE = [2, 16, 17, 18, 28];

const LearnContext = createContext<LearnApi | null>(null);

function unique(values: number[]): number[] {
  return [...new Set(values)].sort((a, b) => a - b);
}

function parse(raw: string | null): Model {
  if (!raw) return EMPTY;
  try {
    const value = JSON.parse(raw) as Partial<Model>;
    return {
      welcomeSeen: value.welcomeSeen === true,
      depth: value.depth === 'new' || value.depth === 'basics' ? value.depth : null,
      read: Array.isArray(value.read) ? unique(value.read.filter((n) => typeof n === 'number')) : [],
      known: Array.isArray(value.known) ? unique(value.known.filter((n) => typeof n === 'number')) : [],
      pinnedSeen: Array.isArray(value.pinnedSeen)
        ? unique(value.pinnedSeen.filter((n) => typeof n === 'number'))
        : [],
    };
  } catch {
    return EMPTY;
  }
}

export function LearnProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [model, setModel] = useState<Model>(EMPTY);

  useEffect(() => {
    let cancel = false;
    readStored(KEY)
      .then((raw) => {
        if (!cancel) setModel(parse(raw));
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancel) setReady(true);
      });
    return () => {
      cancel = true;
    };
  }, []);

  const persist = useCallback((next: Model) => {
    setModel(next);
    writeStored(KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);

  const api = useMemo<LearnApi>(() => {
    const canSkipPartOne = PINNED_GATE.every((n) => model.pinnedSeen.includes(n));
    return {
      ready,
      welcomeSeen: model.welcomeSeen,
      depth: model.depth ?? 'new',
      chosen: model.depth,
      read: model.read,
      known: model.known,
      pinnedSeen: model.pinnedSeen,
      readCount: model.read.length,
      dismissWelcome: () => persist({ ...model, welcomeSeen: true }),
      setDepth: (depth) => persist({ ...model, depth, welcomeSeen: true }),
      markRead: (n) => {
        if (model.read.includes(n)) return;
        persist({ ...model, read: unique([...model.read, n]) });
      },
      markKnown: (n) => {
        persist({ ...model, read: unique([...model.read, n]), known: unique([...model.known, n]) });
      },
      markPinned: (n) => {
        if (model.pinnedSeen.includes(n)) return;
        persist({ ...model, pinnedSeen: unique([...model.pinnedSeen, n]) });
      },
      canSkipPartOne,
      skipPartOne: () => {
        if (!canSkipPartOne) return;
        const partOne = Array.from({ length: 19 }, (_, index) => index + 1);
        const known = partOne.filter((n) => n !== 1 && n !== 20);
        persist({
          ...model,
          read: unique([...model.read, ...partOne]),
          known: unique([...model.known, ...known]),
        });
      },
      resetRead: () => persist({ ...model, read: [], known: [], pinnedSeen: [] }),
    };
  }, [model, persist, ready]);

  return <LearnContext.Provider value={api}>{children}</LearnContext.Provider>;
}

export function useLearn(): LearnApi {
  const value = useContext(LearnContext);
  if (!value) throw new Error('Learn storage is not ready');
  return value;
}
