// The current practice session, shared between the chat and summary screens.
// Kept in memory only: nothing the child says is stored on the device yet.

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { Level, Scenario, Turn } from './api';

export type SessionStats = {
  /** Times the child spoke (or typed) a turn. Stars are earned per turn. */
  childTurns: number;
  /** Malay share of each child turn, 0..1, as judged by Kancil. */
  malayShares: number[];
};

type SessionState = {
  level: Level;
  setLevel: (level: Level) => void;
  scenario: Scenario | null;
  turns: Turn[];
  stats: SessionStats;
  start: (scenario: Scenario) => void;
  addTurn: (turn: Turn, malayShare?: number) => void;
};

const SessionContext = createContext<SessionState | null>(null);

const emptyStats: SessionStats = { childTurns: 0, malayShares: [] };

export function SessionProvider({ children }: { children: ReactNode }) {
  const [level, setLevel] = useState<Level>('pemula');
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [stats, setStats] = useState<SessionStats>(emptyStats);

  const value = useMemo<SessionState>(
    () => ({
      level,
      setLevel,
      scenario,
      turns,
      stats,
      start: (s) => {
        setScenario(s);
        setTurns([{ speaker: 'kancil', text: s.opener_ms }]);
        setStats(emptyStats);
      },
      addTurn: (turn, malayShare) => {
        setTurns((t) => [...t, turn]);
        if (turn.speaker === 'child') {
          setStats((s) => ({ ...s, childTurns: s.childTurns + 1 }));
        }
        if (malayShare !== undefined) {
          setStats((s) => ({ ...s, malayShares: [...s.malayShares, malayShare] }));
        }
      },
    }),
    [level, scenario, turns, stats],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}

export function averageMalayShare(stats: SessionStats): number | null {
  if (stats.malayShares.length === 0) return null;
  return stats.malayShares.reduce((a, b) => a + b, 0) / stats.malayShares.length;
}
