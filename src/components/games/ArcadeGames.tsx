import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CloseIcon, ReloadIcon } from '../Icons';

/**
 * Six additional original Orca mini-games. Echo and Aspect live in their own
 * files. Every game here is fully playable and reports a numeric score.
 */

export interface GameProps {
  onScore?: (score: number) => void;
  onExit?: () => void;
}

const Shell: React.FC<{
  title: string;
  tagline: string;
  score: number;
  best?: number;
  state: 'ready' | 'playing' | 'won' | 'lost';
  onStart: () => void;
  onRestart: () => void;
  children: React.ReactNode;
  accent?: string;
}> = ({ title, tagline, score, best, state, onStart, onRestart, children, accent = '#28C2B8' }) => (
  <div className="flex h-full w-full flex-col" style={{ background: 'var(--bg-page)' }}>
    <div
      className="flex h-11 shrink-0 items-center justify-between gap-2 px-3"
      style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-chrome)' }}
    >
      <div className="min-w-0">
        <div className="truncate text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
          {title}
        </div>
        <div className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
          {tagline}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="text-[11px] tabular-nums" style={{ color: 'var(--accent)' }}>
          Score {score}
        </span>
        {typeof best === 'number' && best > 0 && (
          <span className="text-[10px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
            Best {best}
          </span>
        )}
        <button
          type="button"
          onClick={onRestart}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)' }}
          aria-label={`Restart ${title}`}
        >
          <ReloadIcon size={13} />
        </button>
      </div>
    </div>
    <div className="relative flex-1 min-h-0 overflow-hidden">
      {children}
      {state !== 'playing' && (
        <div className="absolute inset-0 flex items-center justify-center p-4" style={{ background: 'rgba(4,12,22,0.72)' }}>
          <div
            className="anim-pop w-full max-w-xs rounded-2xl p-5 text-center"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)' }}
          >
            <div className="font-display text-base font-semibold" style={{ color: state === 'won' ? accent : 'var(--text-primary)' }}>
              {state === 'ready' ? title : state === 'won' ? 'You did it!' : 'Lost in the tide'}
            </div>
            <p className="mt-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              {state === 'ready'
                ? tagline
                : state === 'won'
                ? `Final score: ${score}`
                : `Score: ${score}. Try again?`}
            </p>
            <button
              type="button"
              onClick={onStart}
              className="mt-3 cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition hover:brightness-110"
              style={{ background: accent, color: '#08131f' }}
            >
              {state === 'ready' ? 'Start' : 'Play again'}
            </button>
          </div>
        </div>
      )}
    </div>
  </div>
);

const useScoreReporter = (onScore?: (score: number) => void) => {
  const ref = useRef(onScore);
  useEffect(() => {
    ref.current = onScore;
  }, [onScore]);
  return useCallback((score: number) => ref.current?.(score), []);
};

// ---------------------------------------------------------------------------
// Reconnect — rotate pipes to route packets to the router
// ---------------------------------------------------------------------------

type Cell = { mask: number; fixed: boolean };

const N = 1;
const E = 2;
const S = 4;
const W = 8;

const rotateMask = (mask: number) => ((mask << 1) | (mask >> 3)) & 15;

const maskType = (mask: number): string => {
  switch (mask) {
    case E | W:
    case N | S:
      return 'straight';
    case N | E:
    case E | S:
    case S | W:
    case W | N:
      return 'elbow';
    case N | E | W:
    case E | S | N:
    case S | W | E:
    case W | N | S:
      return 'tee';
    case 15:
      return 'cross';
    default:
      return 'empty';
  }
};

export const ReconnectGame: React.FC<GameProps & { best?: number }> = ({ onScore, best }) => {
  const GRID_W = 6;
  const GRID_H = 4;
  const [cells, setCells] = useState<Cell[]>([]);
  const [moves, setMoves] = useState(0);
  const [state, setState] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready');
  const report = useScoreReporter(onScore);

  const generate = useCallback(() => {
    const grid: Cell[] = Array.from({ length: GRID_W * GRID_H }, () => ({ mask: 0, fixed: false }));
    const sourceIndex = 1 * GRID_W + 0;
    const routerIndex = 2 * GRID_W + (GRID_W - 1);
    // Random walk from source to router.
    const path: Array<{ x: number; y: number }> = [{ x: 0, y: 1 }];
    let x = 0;
    let y = 1;
    const targetX = GRID_W - 1;
    const targetY = 2;
    let guard = 0;
    while ((x !== targetX || y !== targetY) && guard < 200) {
      guard += 1;
      const options: Array<{ x: number; y: number }> = [];
      if (x < targetX) options.push({ x: x + 1, y });
      if (y < targetY) options.push({ x, y: y + 1 });
      if (y > targetY) options.push({ x, y: y - 1 });
      if (x < targetX - 1 && Math.random() < 0.35) options.push({ x: x + 1, y });
      const pick = options[Math.floor(Math.random() * options.length)];
      if (path.some((p) => p.x === pick.x && p.y === pick.y)) {
        if (x < targetX) x += 1;
        else if (y < targetY) y += 1;
        else y -= 1;
      } else {
        x = pick.x;
        y = pick.y;
      }
      if (!path.some((p) => p.x === x && p.y === y)) path.push({ x, y });
    }
    // Assign masks along the path.
    for (let i = 0; i < path.length; i += 1) {
      const current = path[i];
      const prev = path[i - 1];
      const next = path[i + 1];
      let mask = 0;
      if (prev) {
        if (prev.x < current.x) mask |= W;
        if (prev.x > current.x) mask |= E;
        if (prev.y < current.y) mask |= N;
        if (prev.y > current.y) mask |= S;
      } else {
        mask |= E;
      }
      if (next) {
        if (next.x < current.x) mask |= W;
        if (next.x > current.x) mask |= E;
        if (next.y < current.y) mask |= N;
        if (next.y > current.y) mask |= S;
      } else {
        mask |= W;
      }
      grid[current.y * GRID_W + current.x] = { mask, fixed: false };
    }
    grid[sourceIndex] = { mask: E, fixed: true };
    grid[routerIndex] = { mask: W, fixed: true };
    // Fill decoys and scramble.
    const decoyMasks = [E | W, N | E, N | E | W, 15, 0];
    for (let i = 0; i < grid.length; i += 1) {
      if (grid[i].mask === 0) {
        grid[i] = { mask: decoyMasks[Math.floor(Math.random() * decoyMasks.length)], fixed: false };
      }
      if (!grid[i].fixed) {
        const rotations = Math.floor(Math.random() * 4);
        for (let r = 0; r < rotations; r += 1) grid[i].mask = rotateMask(grid[i].mask);
      }
    }
    return grid;
  }, []);

  useEffect(() => {
    setCells(generate());
  }, [generate]);

  const connected = useCallback(
    (grid: Cell[]) => {
      const sourceIndex = 1 * GRID_W + 0;
      const routerIndex = 2 * GRID_W + (GRID_W - 1);
      const visited = new Set<number>([sourceIndex]);
      const queue = [sourceIndex];
      while (queue.length) {
        const index = queue.shift()!;
        const x = index % GRID_W;
        const y = Math.floor(index / GRID_W);
        const mask = grid[index].mask;
        const neighbours: Array<[number, number, number, number]> = [
          [x, y - 1, N, S],
          [x + 1, y, E, W],
          [x, y + 1, S, N],
          [x - 1, y, W, E],
        ];
        for (const [nx, ny, out, inn] of neighbours) {
          if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
          if (!(mask & out)) continue;
          const nIndex = ny * GRID_W + nx;
          if (!(grid[nIndex].mask & inn)) continue;
          if (!visited.has(nIndex)) {
            visited.add(nIndex);
            queue.push(nIndex);
          }
        }
      }
      return visited.has(routerIndex);
    },
    []
  );

  const start = () => {
    const grid = generate();
    setCells(grid);
    setMoves(0);
    setState('playing');
  };

  const rotate = (index: number) => {
    if (state !== 'playing' || cells[index].fixed) return;
    const next = cells.map((cell, i) => (i === index ? { ...cell, mask: rotateMask(cell.mask) } : cell));
    setCells(next);
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    if (connected(next)) {
      const score = Math.max(100, 1000 - nextMoves * 25);
      report(score);
      setState('won');
    }
  };

  return (
    <Shell
      title="Reconnect"
      tagline="Rotate the pipes to reach the router"
      score={Math.max(0, 1000 - moves * 25)}
      best={best}
      state={state}
      onStart={start}
      onRestart={start}
      accent="#67A9FF"
    >
      <div className="flex h-full flex-col items-center justify-center gap-3 p-4">
        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${GRID_W}, minmax(0, 1fr))`, width: '100%', maxWidth: 460 }}
        >
          {cells.map((cell, index) => {
            const x = index % GRID_W;
            const y = Math.floor(index / GRID_W);
            const isSource = x === 0 && y === 1;
            const isRouter = x === GRID_W - 1 && y === 2;
            return (
              <button
                key={index}
                type="button"
                disabled={cell.fixed}
                onClick={() => rotate(index)}
                className="relative aspect-square cursor-pointer rounded-lg transition hover:bg-[var(--bg-hover)] disabled:cursor-default"
                style={{
                  background: isRouter ? 'rgba(103,169,255,0.18)' : 'var(--bg-surface)',
                  border: `1px solid ${isRouter ? '#67A9FF' : isSource ? '#28C2B8' : 'var(--border-subtle)'}`,
                }}
                aria-label={isRouter ? 'Router' : isSource ? 'Source' : `Pipe ${maskType(cell.mask)}`}
              >
                <svg viewBox="0 0 40 40" className="h-full w-full">
                  {cell.mask & N && <rect x="17" y="0" width="6" height="20" fill="currentColor" />}
                  {cell.mask & E && <rect x="20" y="17" width="20" height="6" fill="currentColor" />}
                  {cell.mask & S && <rect x="17" y="20" width="6" height="20" fill="currentColor" />}
                  {cell.mask & W && <rect x="0" y="17" width="20" height="6" fill="currentColor" />}
                  <circle cx="20" cy="20" r="5" fill="currentColor" />
                </svg>
                {isSource && (
                  <span className="absolute bottom-0.5 left-0.5 text-[8px] font-bold" style={{ color: '#28C2B8' }}>
                    SRC
                  </span>
                )}
                {isRouter && (
                  <span className="absolute right-0.5 bottom-0.5 text-[8px] font-bold" style={{ color: '#67A9FF' }}>
                    DST
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Click a pipe to rotate it. Connect the teal source to the blue router. {moves} moves.
        </p>
      </div>
    </Shell>
  );
};

// ---------------------------------------------------------------------------
// Pop-Up Panic — close fake pop-ups before they fill the screen
// ---------------------------------------------------------------------------

interface Popup {
  id: number;
  x: number;
  y: number;
  title: string;
  body: string;
  color: string;
}

const POPUP_TITLES = ['You won a prize!', 'Cookie banner', 'Subscribe now', 'Hot singles', 'Claim reward', 'Update required'];
const POPUP_BODIES = ['Click here to claim', 'We value your privacy', 'Do not miss out', 'Your device is 99% full'];

export const PopupPanicGame: React.FC<GameProps & { best?: number }> = ({ onScore, best }) => {
  const [popups, setPopups] = useState<Popup[]>([]);
  const [closed, setClosed] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [state, setState] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready');
  const idRef = useRef(0);
  const areaRef = useRef<HTMLDivElement>(null);
  const report = useScoreReporter(onScore);

  const spawn = useCallback(() => {
    const area = areaRef.current;
    const width = area?.clientWidth ?? 600;
    const height = area?.clientHeight ?? 400;
    const id = ++idRef.current;
    const popup: Popup = {
      id,
      x: 8 + Math.random() * Math.max(20, width - 220),
      y: 8 + Math.random() * Math.max(20, height - 150),
      title: POPUP_TITLES[Math.floor(Math.random() * POPUP_TITLES.length)],
      body: POPUP_BODIES[Math.floor(Math.random() * POPUP_BODIES.length)],
      color: ['#F3A2BE', '#F2C57C', '#9D96F2', '#67A9FF'][Math.floor(Math.random() * 4)],
    };
    setPopups((prev) => [...prev, popup]);
  }, []);

  useEffect(() => {
    if (state !== 'playing') return;
    const spawnTimer = window.setInterval(spawn, 900);
    const clock = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(clock);
          report(closed * 40);
          setState('won');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(spawnTimer);
      window.clearInterval(clock);
    };
  }, [state, spawn, closed, report]);

  useEffect(() => {
    if (popups.length >= 8) {
      report(closed * 40);
      setState('lost');
    }
  }, [popups.length, closed, report]);

  const start = () => {
    setPopups([]);
    setClosed(0);
    setTimeLeft(45);
    setState('playing');
  };

  const closePopup = (id: number) => {
    setPopups((prev) => prev.filter((popup) => popup.id !== id));
    setClosed((prev) => prev + 1);
  };

  return (
    <Shell
      title="Pop-Up Panic"
      tagline="Close the flood before it fills the screen"
      score={closed * 40}
      best={best}
      state={state}
      onStart={start}
      onRestart={start}
      accent="#F3A2BE"
    >
      <div ref={areaRef} className="relative h-full w-full overflow-hidden" style={{ background: '#0a1522' }}>
        <div
          className="absolute top-2 left-1/2 z-10 -translate-x-1/2 rounded-full px-3 py-1 text-[11px] font-bold"
          style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}
        >
          {timeLeft}s · {closed} closed · {popups.length}/8
        </div>
        {popups.map((popup) => (
          <div
            key={popup.id}
            className="anim-pop absolute w-44 rounded-xl p-2.5 shadow-xl"
            style={{ left: popup.x, top: popup.y, background: 'var(--bg-elevated)', border: `1px solid ${popup.color}` }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-[11px] font-bold" style={{ color: popup.color }}>
                {popup.title}
              </div>
              <button
                type="button"
                onClick={() => closePopup(popup.id)}
                className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--text-secondary)' }}
                aria-label="Close popup"
              >
                <CloseIcon size={10} />
              </button>
            </div>
            <div className="mt-1 text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              {popup.body}
            </div>
            <button
              type="button"
              onClick={() => closePopup(popup.id)}
              className="mt-2 w-full cursor-pointer rounded-md py-1 text-[10px] font-bold"
              style={{ background: popup.color, color: '#08131f' }}
            >
              Got it
            </button>
          </div>
        ))}
      </div>
    </Shell>
  );
};

// ---------------------------------------------------------------------------
// RAM Garden — prune memory-hungry tab plants
// ---------------------------------------------------------------------------

interface Plant {
  id: number;
  name: string;
  growth: number;
  rate: number;
  needed: boolean;
  asleep: boolean;
}

const PLANT_NAMES = ['Docs', 'Map', 'Mail', 'Video', 'Shop', 'Chat'];

export const RamGardenGame: React.FC<GameProps & { best?: number }> = ({ onScore, best }) => {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [timeLeft, setTimeLeft] = useState(60);
  const [state, setState] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready');
  const report = useScoreReporter(onScore);

  const start = () => {
    const neededIndex = Math.floor(Math.random() * PLANT_NAMES.length);
    setPlants(
      PLANT_NAMES.map((name, index) => ({
        id: index,
        name,
        growth: 10 + Math.random() * 10,
        rate: 0.5 + Math.random() * 0.9,
        needed: index === neededIndex,
        asleep: false,
      }))
    );
    setTimeLeft(60);
    setState('playing');
  };

  useEffect(() => {
    if (state !== 'playing') return;
    const tick = window.setInterval(() => {
      setPlants((prev) =>
        prev.map((plant) => (plant.asleep ? plant : { ...plant, growth: plant.growth + plant.rate }))
      );
    }, 200);
    const clock = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(clock);
          report(1000);
          setState('won');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(tick);
      window.clearInterval(clock);
    };
  }, [state, report]);

  const total = plants.reduce((sum, plant) => sum + (plant.asleep ? 0 : plant.growth), 0);
  useEffect(() => {
    if (state === 'playing' && total > 320) {
      report(Math.max(0, Math.round(600 - total)));
      setState('lost');
    }
    if (state === 'playing' && plants.some((plant) => plant.needed && plant.asleep)) {
      report(0);
      setState('lost');
    }
  }, [total, plants, state, report]);

  const toggle = (id: number) => {
    setPlants((prev) => prev.map((plant) => (plant.id === id ? { ...plant, asleep: !plant.asleep } : plant)));
  };

  return (
    <Shell
      title="RAM Garden"
      tagline="Sleep hungry plants, but not the one you need"
      score={Math.max(0, Math.round(600 - total))}
      best={best}
      state={state}
      onStart={start}
      onRestart={start}
      accent="#9D96F2"
    >
      <div className="flex h-full flex-col items-center justify-center gap-3 p-4" style={{ background: '#0a1522' }}>
        <div className="w-full max-w-md">
          <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span>Memory used</span>
            <span className="tabular-nums">{Math.round(total)} / 320 MB · {timeLeft}s</span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--border-subtle)' }}>
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{ width: `${Math.min(100, (total / 320) * 100)}%`, background: total > 240 ? '#ef7b88' : '#9D96F2' }}
            />
          </div>
        </div>
        <div className="grid w-full max-w-md grid-cols-3 gap-2">
          {plants.map((plant) => (
            <button
              key={plant.id}
              type="button"
              onClick={() => toggle(plant.id)}
              className="flex cursor-pointer flex-col items-center rounded-xl p-2.5 transition hover:bg-[var(--bg-hover)]"
              style={{
                background: plant.asleep ? 'var(--bg-surface)' : 'rgba(157,150,242,0.12)',
                border: `1px solid ${plant.needed ? '#F2C57C' : 'var(--border-subtle)'}`,
                opacity: plant.asleep ? 0.6 : 1,
              }}
            >
              <div className="relative h-12 w-8">
                <div
                  className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-t-full"
                  style={{
                    width: 10 + plant.growth / 8,
                    height: 12 + plant.growth,
                    background: plant.asleep ? '#5d6b7d' : '#9D96F2',
                    transition: 'height 200ms linear',
                  }}
                />
              </div>
              <div className="mt-1 text-[10px] font-bold" style={{ color: 'var(--text-primary)' }}>
                {plant.name}
              </div>
              <div className="text-[9px]" style={{ color: plant.needed ? '#F2C57C' : 'var(--text-muted)' }}>
                {plant.needed ? '★ needed' : plant.asleep ? 'asleep' : `${Math.round(plant.growth)} MB`}
              </div>
            </button>
          ))}
        </div>
        <p className="text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Click a plant to sleep it. Keep total memory under 320 MB for 60 seconds. Do not sleep the ★ tab.
        </p>
      </div>
    </Shell>
  );
};

// ---------------------------------------------------------------------------
// Tracker Tag — guard the cookie jar
// ---------------------------------------------------------------------------

interface Tracker {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  caught: boolean;
}

export const TrackerTagGame: React.FC<GameProps & { best?: number }> = ({ onScore, best }) => {
  const [trackers, setTrackers] = useState<Tracker[]>([]);
  const [stolen, setStolen] = useState(0);
  const [caught, setCaught] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [state, setState] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready');
  const idRef = useRef(0);
  const areaRef = useRef<HTMLDivElement>(null);
  const report = useScoreReporter(onScore);

  const start = () => {
    setTrackers([]);
    setStolen(0);
    setCaught(0);
    setTimeLeft(45);
    setState('playing');
  };

  useEffect(() => {
    if (state !== 'playing') return;
    const spawn = window.setInterval(() => {
      const area = areaRef.current;
      const width = area?.clientWidth ?? 600;
      const height = area?.clientHeight ?? 400;
      const side = Math.floor(Math.random() * 4);
      let x = 0;
      let y = 0;
      if (side === 0) { x = Math.random() * width; y = -20; }
      if (side === 1) { x = width + 20; y = Math.random() * height; }
      if (side === 2) { x = Math.random() * width; y = height + 20; }
      if (side === 3) { x = -20; y = Math.random() * height; }
      const cx = width / 2;
      const cy = height - 50;
      const dx = cx - x;
      const dy = cy - y;
      const length = Math.hypot(dx, dy) || 1;
      const speed = 0.6 + Math.random() * 0.7;
      const id = ++idRef.current;
      setTrackers((prev) => [...prev, { id, x, y, vx: (dx / length) * speed, vy: (dy / length) * speed, caught: false }]);
    }, 800);
    const tick = window.setInterval(() => {
      setTrackers((prev) => {
        const area = areaRef.current;
        const width = area?.clientWidth ?? 600;
        const height = area?.clientHeight ?? 400;
        const cx = width / 2;
        const cy = height - 50;
        const next: Tracker[] = [];
        for (const tracker of prev) {
          if (tracker.caught) continue;
          const x = tracker.x + tracker.vx;
          const y = tracker.y + tracker.vy;
          if (Math.hypot(x - cx, y - cy) < 34) {
            setStolen((value) => value + 1);
            continue;
          }
          next.push({ ...tracker, x, y });
        }
        return next;
      });
    }, 30);
    const clock = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(clock);
          report(caught * 50);
          setState('won');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(spawn);
      window.clearInterval(tick);
      window.clearInterval(clock);
    };
  }, [state, caught, report]);

  useEffect(() => {
    if (stolen >= 5) {
      report(caught * 50);
      setState('lost');
    }
  }, [stolen, caught, report]);

  const catchTracker = (id: number) => {
    setTrackers((prev) => prev.map((tracker) => (tracker.id === id ? { ...tracker, caught: true } : tracker)));
    setCaught((prev) => prev + 1);
  };

  return (
    <Shell
      title="Tracker Tag"
      tagline="Catch trackers before they steal your cookies"
      score={caught * 50}
      best={best}
      state={state}
      onStart={start}
      onRestart={start}
      accent="#E88A6B"
    >
      <div ref={areaRef} className="relative h-full w-full overflow-hidden" style={{ background: '#0a1522' }}>
        <div
          className="absolute top-2 left-1/2 z-10 -translate-x-1/2 rounded-full px-3 py-1 text-[11px] font-bold"
          style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}
        >
          {timeLeft}s · {caught} caught · {stolen}/5 stolen
        </div>
        <div
          className="absolute bottom-6 left-1/2 flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full"
          style={{ background: 'rgba(232,138,107,0.18)', border: '2px solid #E88A6B' }}
        >
          <span className="text-2xl">🍪</span>
        </div>
        {trackers.map((tracker) => (
          <button
            key={tracker.id}
            type="button"
            onClick={() => catchTracker(tracker.id)}
            className="absolute flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition hover:scale-110"
            style={{
              left: tracker.x - 16,
              top: tracker.y - 16,
              background: 'rgba(239,123,136,0.2)',
              border: '1.5px solid #ef7b88',
              color: '#ef7b88',
            }}
            aria-label="Catch tracker"
          >
            <span className="text-xs">👁</span>
          </button>
        ))}
      </div>
    </Shell>
  );
};

// ---------------------------------------------------------------------------
// Deep Dive — guide the orca down the trench
// ---------------------------------------------------------------------------

interface DiveState {
  y: number;
  vy: number;
  rocks: Array<{ x: number; y: number; r: number }>;
  fish: Array<{ x: number; y: number; taken: boolean }>;
  score: number;
  distance: number;
  dead: boolean;
}

export const DeepDiveGame: React.FC<GameProps & { best?: number }> = ({ onScore, best }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<DiveState>({ y: 80, vy: 0, rocks: [], fish: [], score: 0, distance: 0, dead: false });
  const [state, setState] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready');
  const [score, setScore] = useState(0);
  const report = useScoreReporter(onScore);

  const start = () => {
    stateRef.current = { y: 80, vy: 0, rocks: [], fish: [], score: 0, distance: 0, dead: false };
    setScore(0);
    setState('playing');
  };

  const kick = useCallback(() => {
    if (stateRef.current.dead) return;
    stateRef.current.vy = -2.4;
  }, []);

  useEffect(() => {
    if (state !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();
    const resize = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp') {
        e.preventDefault();
        kick();
      }
    };
    window.addEventListener('keydown', onKey);

    const loop = (now: number) => {
      const dt = Math.min(40, now - last) / 16.6;
      last = now;
      const s = stateRef.current;
      if (!s.dead) {
        s.vy = Math.min(4, s.vy + 0.12 * dt);
        s.y += s.vy * dt;
        s.distance += 0.4 * dt;
        // spawn
        if (Math.random() < 0.05 * dt) {
          s.rocks.push({ x: Math.random() * canvas.width, y: -20, r: 10 + Math.random() * 16 });
        }
        if (Math.random() < 0.03 * dt) {
          s.fish.push({ x: Math.random() * canvas.width, y: -20, taken: false });
        }
        for (const rock of s.rocks) rock.y += 1.6 * dt;
        for (const fish of s.fish) fish.y += 1.2 * dt;
        s.rocks = s.rocks.filter((rock) => rock.y < canvas.height + 40);
        s.fish = s.fish.filter((fish) => fish.y < canvas.height + 40);
        const orcaX = canvas.width / 2;
        const orcaY = s.y;
        for (const rock of s.rocks) {
          if (Math.hypot(rock.x - orcaX, rock.y - orcaY) < rock.r + 14) {
            s.dead = true;
            report(s.score);
            setScore(s.score);
            setState('lost');
          }
        }
        for (const fish of s.fish) {
          if (!fish.taken && Math.hypot(fish.x - orcaX, fish.y - orcaY) < 26) {
            fish.taken = true;
            s.score += 10;
            setScore(s.score);
          }
        }
        if (orcaY > canvas.height - 20 || orcaY < 10) {
          s.dead = true;
          report(s.score);
          setScore(s.score);
          setState('lost');
        }
      }
      // draw
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, '#0d2438');
      gradient.addColorStop(1, '#04101c');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#8EA8C3';
      for (const rock of s.rocks) {
        ctx.beginPath();
        ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#F2C57C';
      for (const fish of s.fish) {
        if (fish.taken) continue;
        ctx.beginPath();
        ctx.ellipse(fish.x, fish.y, 9, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // orca
      const orcaX = canvas.width / 2;
      ctx.save();
      ctx.translate(orcaX, s.y);
      ctx.rotate(Math.max(-0.4, Math.min(0.5, s.vy * 0.12)));
      ctx.fillStyle = '#163554';
      ctx.strokeStyle = '#28C2B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EAF2F8';
      ctx.beginPath();
      ctx.ellipse(4, 4, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKey);
    };
  }, [state, kick, report]);

  return (
    <Shell
      title="Deep Dive"
      tagline="Tap or press Space to kick upward"
      score={score}
      best={best}
      state={state}
      onStart={start}
      onRestart={start}
      accent="#8EA8C3"
    >
      <canvas ref={canvasRef} className="h-full w-full" onPointerDown={kick} />
    </Shell>
  );
};

// ---------------------------------------------------------------------------
// Barrel Roll — time the roll through the rings
// ---------------------------------------------------------------------------

export const BarrelRollGame: React.FC<GameProps & { best?: number }> = ({ onScore, best }) => {
  const [position, setPosition] = useState(0);
  const [rings, setRings] = useState<number[]>([]);
  const [hits, setHits] = useState(0);
  const [rolls, setRolls] = useState(3);
  const [timeLeft, setTimeLeft] = useState(30);
  const [state, setState] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready');
  const posRef = useRef(0);
  const report = useScoreReporter(onScore);

  const start = () => {
    setPosition(0);
    posRef.current = 0;
    setRings(Array.from({ length: 6 }, () => 10 + Math.random() * 80));
    setHits(0);
    setRolls(3);
    setTimeLeft(30);
    setState('playing');
  };

  useEffect(() => {
    if (state !== 'playing') return;
    const tick = window.setInterval(() => {
      posRef.current = (posRef.current + 1.4) % 100;
      setPosition(posRef.current);
    }, 30);
    const clock = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(clock);
          report(hits * 100);
          setState(hits > 0 ? 'won' : 'lost');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(tick);
      window.clearInterval(clock);
    };
  }, [state, hits, report]);

  const roll = () => {
    if (state !== 'playing' || rolls <= 0) return;
    const inRing = rings.some((ring) => Math.abs(position - ring) < 7);
    setRolls((prev) => prev - 1);
    if (inRing) {
      setHits((prev) => prev + 1);
    }
  };

  return (
    <Shell
      title="Barrel Roll"
      tagline="Press Space when the wave is inside a ring"
      score={hits * 100}
      best={best}
      state={state}
      onStart={start}
      onRestart={start}
      accent="#28C2B8"
    >
      <div
        className="flex h-full flex-col items-center justify-center gap-4 p-4"
        style={{ background: 'linear-gradient(180deg,#0d2438,#04101c)' }}
      >
        <div className="w-full max-w-lg">
          <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span>{timeLeft}s</span>
            <span>{rolls} rolls left · {hits} rings</span>
          </div>
          <div
            className="relative mt-2 h-20 w-full overflow-hidden rounded-2xl"
            style={{ background: 'rgba(40,194,184,0.08)', border: '1px solid var(--border-subtle)' }}
          >
            {rings.map((ring, index) => (
              <div
                key={index}
                className="absolute top-1/2 h-12 w-12 -translate-y-1/2 rounded-full"
                style={{ left: `${ring}%`, border: '2px solid #28C2B8', background: 'rgba(40,194,184,0.12)' }}
              />
            ))}
            <div
              className="absolute top-1/2 h-14 w-14 -translate-y-1/2 rounded-full"
              style={{ left: `${position}%`, background: 'rgba(242,197,124,0.25)', border: '2px solid #F2C57C' }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={roll}
          className="cursor-pointer rounded-full px-6 py-3 text-sm font-bold transition hover:brightness-110 active:scale-95"
          style={{ background: '#28C2B8', color: '#08131f' }}
        >
          Roll! (Space)
        </button>
        <p className="text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>
          The wave moves on its own. Roll when it overlaps a ring.
        </p>
      </div>
    </Shell>
  );
};
