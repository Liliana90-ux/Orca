import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LayoutHorizontalIcon, LayoutVerticalIcon, ReloadIcon } from './Icons';

interface AspectGameProps {
  onRequestResize?: (preset: 'wide' | 'narrow') => void;
  windowWidth: number;
  canResizeWindow: boolean;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface LevelDef {
  name: string;
  hint: string;
  spawn: { x: number; y: number };
  goal: { x: number; y: number };
  solid: Rect[];
  wideBridges: Rect[];
  narrowLadders: Rect[];
  keys: Array<{ x: number; y: number }>;
}

const WORLD_W = 480;
const WORLD_H = 290;

const LEVELS: LevelDef[] = [
  {
    name: '1 · Gap & Ladder',
    hint: 'Resize WIDE to close the bridge, then NARROW to drop the ladder.',
    spawn: { x: 62, y: 214 },
    goal: { x: 416, y: 102 },
    solid: [
      { x: 20, y: 238, w: 120, h: 18 },
      { x: 300, y: 238, w: 160, h: 18 },
      { x: 264, y: 126, w: 196, h: 16 },
    ],
    wideBridges: [{ x: 140, y: 238, w: 160, h: 14 }],
    narrowLadders: [{ x: 338, y: 126, w: 30, h: 112 }],
    keys: [],
  },
  {
    name: '2 · Sky Bridge',
    hint: 'Go NARROW to climb for the pearl key, then WIDE to cross the sky.',
    spawn: { x: 56, y: 218 },
    goal: { x: 410, y: 106 },
    solid: [
      { x: 22, y: 242, w: 138, h: 18 },
      { x: 22, y: 130, w: 138, h: 16 },
      { x: 328, y: 130, w: 130, h: 16 },
    ],
    wideBridges: [{ x: 160, y: 130, w: 168, h: 14 }],
    narrowLadders: [{ x: 106, y: 130, w: 30, h: 112 }],
    keys: [{ x: 52, y: 108 }],
  },
  {
    name: '3 · Tidepool Vault',
    hint: 'Weave between WIDE bridges and NARROW ladders to gather both keys.',
    spawn: { x: 54, y: 222 },
    goal: { x: 154, y: 38 },
    solid: [
      { x: 20, y: 246, w: 120, h: 16 },
      { x: 320, y: 246, w: 140, h: 16 },
      { x: 300, y: 150, w: 160, h: 16 },
      { x: 20, y: 150, w: 120, h: 16 },
      { x: 20, y: 62, w: 174, h: 15 },
    ],
    wideBridges: [
      { x: 140, y: 246, w: 180, h: 13 },
      { x: 140, y: 150, w: 160, h: 13 },
    ],
    narrowLadders: [
      { x: 356, y: 150, w: 28, h: 96 },
      { x: 84, y: 62, w: 28, h: 88 },
    ],
    keys: [
      { x: 424, y: 226 },
      { x: 48, y: 130 },
    ],
  },
];

export const AspectGame: React.FC<AspectGameProps> = ({
  onRequestResize,
  windowWidth,
  canResizeWindow,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [levelIdx, setLevelIdx] = useState(0);
  const [isWide, setIsWide] = useState(windowWidth >= 680);
  const [rotated, setRotated] = useState(false);
  const [keysCollected, setKeysCollected] = useState(0);
  const [wonAll, setWonAll] = useState(false);
  const [flashMsg, setFlashMsg] = useState<string | null>(null);

  const isWideRef = useRef(isWide);
  isWideRef.current = isWide;

  const rotatedRef = useRef(rotated);
  rotatedRef.current = rotated;

  const stateRef = useRef({
    levelIdx: 0,
    px: LEVELS[0].spawn.x,
    py: LEVELS[0].spawn.y,
    pw: 18,
    ph: 22,
    vx: 0,
    vy: 0,
    onGround: false,
    facing: 1,
    collected: new Set<number>(),
    keysDown: new Set<string>(),
    cw: 640,
    ch: 380,
    time: 0,
    transitionBlend: 1, // 1 = wide, 0 = narrow
    levelClearedTimer: 0,
    wonAll: false,
  });

  const loadLevel = useCallback((idx: number) => {
    const lvl = LEVELS[idx];
    const s = stateRef.current;
    s.levelIdx = idx;
    s.px = lvl.spawn.x;
    s.py = lvl.spawn.y;
    s.vx = 0;
    s.vy = 0;
    s.onGround = false;
    s.collected = new Set();
    s.levelClearedTimer = 0;
    s.wonAll = false;
    setLevelIdx(idx);
    setKeysCollected(0);
    setWonAll(false);
  }, []);

  const showFlash = useCallback((text: string) => {
    setFlashMsg(text);
    window.setTimeout(() => {
      setFlashMsg((prev) => (prev === text ? null : prev));
    }, 1100);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const computeAspect = (w: number, h: number) => {
      const naturalWide = w / Math.max(1, h) >= 1.12 && w >= 530;
      const effectiveWide = rotatedRef.current ? !naturalWide : naturalWide;
      if (isWideRef.current !== effectiveWide) {
        isWideRef.current = effectiveWide;
        setIsWide(effectiveWide);
        showFlash(effectiveWide ? 'WIDE — Bridges closed' : 'NARROW — Ladders extended');
      }
    };

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stateRef.current.cw = w;
      stateRef.current.ch = h;
      computeAspect(w, h);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd', ' '].includes(k)) {
        e.preventDefault();
        stateRef.current.keysDown.add(k === ' ' ? 'space' : k);
      } else if (k === 'r') {
        loadLevel(stateRef.current.levelIdx);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      stateRef.current.keysDown.delete(k === ' ' ? 'space' : k);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let raf = 0;
    let last = performance.now();

    const intersects = (ax: number, ay: number, aw: number, ah: number, b: Rect) =>
      ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      s.time += dt;

      const wide = isWideRef.current;
      s.transitionBlend += ((wide ? 1 : 0) - s.transitionBlend) * Math.min(1, dt * 10);

      const lvl = LEVELS[s.levelIdx];

      if (s.levelClearedTimer > 0) {
        s.levelClearedTimer -= dt;
        if (s.levelClearedTimer <= 0) {
          if (s.levelIdx + 1 < LEVELS.length) {
            loadLevel(s.levelIdx + 1);
          } else {
            s.wonAll = true;
            setWonAll(true);
          }
        }
      } else if (!s.wonAll) {
        const left = s.keysDown.has('arrowleft') || s.keysDown.has('a');
        const right = s.keysDown.has('arrowright') || s.keysDown.has('d');
        const up = s.keysDown.has('arrowup') || s.keysDown.has('w');
        const down = s.keysDown.has('arrowdown') || s.keysDown.has('s');
        const jump = s.keysDown.has('space') || up;

        const moveSpeed = 148;
        s.vx = (right ? 1 : 0) * moveSpeed - (left ? 1 : 0) * moveSpeed;
        if (right) s.facing = 1;
        if (left) s.facing = -1;

        // Check active ladders (only when NARROW)
        const activeLadders = wide ? [] : lvl.narrowLadders;
        const playerCenterX = s.px + s.pw / 2;
        const touchingLadder = activeLadders.find(
          (lad) =>
            playerCenterX >= lad.x - 2 &&
            playerCenterX <= lad.x + lad.w + 2 &&
            s.py + s.ph >= lad.y - 2 &&
            s.py <= lad.y + lad.h
        );

        const activePlatforms: Rect[] = wide ? [...lvl.solid, ...lvl.wideBridges] : lvl.solid;

        // Push up gently if a wide bridge closed directly across the player
        for (const plat of activePlatforms) {
          if (intersects(s.px, s.py, s.pw, s.ph, plat)) {
            if (!touchingLadder || Math.abs(plat.y - touchingLadder.y) > 4) {
              if (s.py + s.ph - plat.y <= 14) {
                s.py = plat.y - s.ph;
              }
            }
          }
        }

        if (touchingLadder && (up || down)) {
          s.vy = up ? -128 : 128;
          s.onGround = false;
        } else if (touchingLadder && !s.onGround) {
          // Gently hold on ladder when standing still on it
          s.vy = 0;
        } else {
          if (jump && s.onGround) {
            s.vy = -255;
            s.onGround = false;
          }
          s.vy = Math.min(420, s.vy + 650 * dt);
        }

        // Horizontal step
        const nextX = Math.max(8, Math.min(WORLD_W - s.pw - 8, s.px + s.vx * dt));
        let blockedX = false;
        for (const plat of activePlatforms) {
          // Allow horizontal movement smoothly across ladder top edge
          if (touchingLadder && Math.abs(plat.y - touchingLadder.y) <= 4) continue;
          if (intersects(nextX, s.py + 2, s.pw, s.ph - 4, plat)) {
            blockedX = true;
            break;
          }
        }
        if (!blockedX) s.px = nextX;

        // Vertical step
        const prevBottom = s.py + s.ph;
        let nextY = s.py + s.vy * dt;
        s.onGround = false;

        if (touchingLadder && up && nextY + s.ph <= touchingLadder.y + 1) {
          nextY = touchingLadder.y - s.ph;
          s.vy = 0;
          s.onGround = true;
        } else if (touchingLadder && down) {
          // Stop on floor below ladder
          for (const plat of activePlatforms) {
            if (Math.abs(plat.y - touchingLadder.y) <= 4) continue;
            if (
              s.px + s.pw > plat.x + 2 &&
              s.px < plat.x + plat.w - 2 &&
              prevBottom <= plat.y + 6 &&
              nextY + s.ph >= plat.y
            ) {
              nextY = plat.y - s.ph;
              s.vy = 0;
              s.onGround = true;
              break;
            }
          }
        } else if (s.vy >= 0) {
          for (const plat of activePlatforms) {
            if (
              s.px + s.pw > plat.x + 2 &&
              s.px < plat.x + plat.w - 2 &&
              prevBottom <= plat.y + 8 &&
              nextY + s.ph >= plat.y
            ) {
              nextY = plat.y - s.ph;
              s.vy = 0;
              s.onGround = true;
              break;
            }
          }
        } else if (s.vy < 0 && !touchingLadder) {
          for (const plat of activePlatforms) {
            if (
              s.px + s.pw > plat.x + 2 &&
              s.px < plat.x + plat.w - 2 &&
              s.py >= plat.y + plat.h - 6 &&
              nextY <= plat.y + plat.h
            ) {
              nextY = plat.y + plat.h;
              s.vy = 0;
              break;
            }
          }
        }
        s.py = nextY;

        // Fell into tidepool below -> gentle respawn at start (keep keys!)
        if (s.py > WORLD_H + 18) {
          s.px = lvl.spawn.x;
          s.py = lvl.spawn.y;
          s.vx = 0;
          s.vy = 0;
        }

        // Collect keys
        lvl.keys.forEach((k, i) => {
          if (s.collected.has(i)) return;
          if (Math.hypot(s.px + s.pw / 2 - k.x, s.py + s.ph / 2 - k.y) < 18) {
            s.collected.add(i);
            setKeysCollected(s.collected.size);
          }
        });

        // Goal check
        const unlocked = s.collected.size >= lvl.keys.length;
        if (
          unlocked &&
          Math.hypot(s.px + s.pw / 2 - lvl.goal.x, s.py + s.ph / 2 - lvl.goal.y) < 20
        ) {
          s.levelClearedTimer = 0.85;
          showFlash('Stage clear!');
        }
      }

      // RENDER
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, s.ch);
        bg.addColorStop(0, wide ? '#0A1F33' : '#161C30');
        bg.addColorStop(1, wide ? '#061320' : '#0B101D');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, s.cw, s.ch);

        // Subtle grid lines
        ctx.strokeStyle = 'rgba(234, 242, 248, 0.035)';
        ctx.lineWidth = 1;
        const step = 28;
        for (let gx = 0; gx < s.cw; gx += step) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, s.ch);
          ctx.stroke();
        }
        for (let gy = 0; gy < s.ch; gy += step) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(s.cw, gy);
          ctx.stroke();
        }

        // Fit 480x290 world cleanly with padding
        const pad = 16;
        const scale = Math.min((s.cw - pad * 2) / WORLD_W, (s.ch - pad * 2) / WORLD_H);
        const offsetX = (s.cw - WORLD_W * scale) / 2;
        const offsetY = (s.ch - WORLD_H * scale) / 2;

        ctx.save();
        ctx.translate(offsetX, offsetY);
        ctx.scale(scale, scale);

        // Soft world frame
        ctx.strokeStyle = wide ? 'rgba(40, 194, 184, 0.22)' : 'rgba(242, 197, 124, 0.24)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(4, 4, WORLD_W - 8, WORLD_H - 8);

        // Gentle water line at bottom
        ctx.fillStyle = 'rgba(40, 194, 184, 0.09)';
        ctx.fillRect(5, WORLD_H - 22, WORLD_W - 10, 17);

        // Narrow-only ladders
        for (const lad of lvl.narrowLadders) {
          if (!wide) {
            ctx.strokeStyle = '#F2C57C';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(lad.x + 4, lad.y);
            ctx.lineTo(lad.x + 4, lad.y + lad.h);
            ctx.moveTo(lad.x + lad.w - 4, lad.y);
            ctx.lineTo(lad.x + lad.w - 4, lad.y + lad.h);
            ctx.stroke();
            ctx.lineWidth = 2.2;
            for (let ry = lad.y + 10; ry < lad.y + lad.h - 4; ry += 13) {
              ctx.beginPath();
              ctx.moveTo(lad.x + 4, ry);
              ctx.lineTo(lad.x + lad.w - 4, ry);
              ctx.stroke();
            }
          } else {
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(242, 197, 124, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(lad.x + 3, lad.y + 2, lad.w - 6, lad.h - 4);
            ctx.restore();
            ctx.fillStyle = 'rgba(242, 197, 124, 0.6)';
            ctx.font = '600 8px Manrope, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('NARROW', lad.x + lad.w / 2, lad.y + lad.h / 2 + 3);
          }
        }

        // Solid platforms
        for (const plat of lvl.solid) {
          ctx.fillStyle = '#1E3A58';
          ctx.strokeStyle = '#537799';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 5);
          ctx.fill();
          ctx.stroke();
          // Top highlight
          ctx.fillStyle = 'rgba(234, 242, 248, 0.14)';
          ctx.fillRect(plat.x + 4, plat.y + 2, plat.w - 8, 3);
        }

        // Wide-only bridges (smooth animated slide from edges)
        for (const br of lvl.wideBridges) {
          if (wide) {
            const half = (br.w / 2) * (0.4 + 0.6 * s.transitionBlend);
            ctx.fillStyle = '#28C2B8';
            ctx.strokeStyle = '#9AF5EE';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(br.x, br.y, half + 1, br.h, 4);
            ctx.roundRect(br.x + br.w - half - 1, br.y, half + 1, br.h, 4);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.save();
            ctx.setLineDash([5, 4]);
            ctx.strokeStyle = 'rgba(40, 194, 184, 0.42)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(br.x + 2, br.y + 1, br.w - 4, br.h - 2);
            ctx.restore();
            ctx.fillStyle = 'rgba(40, 194, 184, 0.72)';
            ctx.font = '600 8px Manrope, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('WIDE TO CLOSE', br.x + br.w / 2, br.y + 10);
          }
        }

        // Keys (glowing pearls)
        lvl.keys.forEach((k, i) => {
          if (s.collected.has(i)) return;
          const bob = Math.sin(s.time * 4 + i) * 3;
          ctx.fillStyle = 'rgba(242, 197, 124, 0.24)';
          ctx.beginPath();
          ctx.arc(k.x, k.y + bob, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#F2C57C';
          ctx.beginPath();
          ctx.moveTo(k.x, k.y - 7 + bob);
          ctx.lineTo(k.x + 6.5, k.y + bob);
          ctx.lineTo(k.x, k.y + 7 + bob);
          ctx.lineTo(k.x - 6.5, k.y + bob);
          ctx.closePath();
          ctx.fill();
        });

        // Goal portal
        const unlocked = s.collected.size >= lvl.keys.length;
        const pulse = Math.sin(s.time * 3.5) * 2;
        ctx.strokeStyle = unlocked ? '#28C2B8' : 'rgba(234, 242, 248, 0.35)';
        ctx.fillStyle = unlocked ? 'rgba(40, 194, 184, 0.25)' : 'rgba(18, 39, 63, 0.6)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(lvl.goal.x, lvl.goal.y, 13 + pulse * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (unlocked) {
          ctx.fillStyle = '#EAF2F8';
          ctx.beginPath();
          ctx.arc(lvl.goal.x, lvl.goal.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(234, 242, 248, 0.6)';
          ctx.font = '700 8px Manrope, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${s.collected.size}/${lvl.keys.length}`, lvl.goal.x, lvl.goal.y + 3);
        }

        // Player sprite (tiny cute rounded orca-explorer)
        ctx.save();
        ctx.translate(s.px, s.py);
        ctx.fillStyle = '#EAF2F8';
        ctx.strokeStyle = '#0B1E33';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(0, 0, s.pw, s.ph, 6);
        ctx.fill();
        ctx.stroke();
        // Little navy cap
        ctx.fillStyle = '#183C5E';
        ctx.beginPath();
        ctx.roundRect(0, 0, s.pw, 9, [6, 6, 2, 2]);
        ctx.fill();
        // Eyes facing direction
        const eyeOffset = s.facing > 0 ? 2 : -2;
        ctx.fillStyle = '#0B1E33';
        ctx.beginPath();
        ctx.arc(6.5 + eyeOffset, 13, 1.5, 0, Math.PI * 2);
        ctx.arc(12 + eyeOffset, 13, 1.5, 0, Math.PI * 2);
        ctx.fill();
        // Little teal scarf
        ctx.fillStyle = '#28C2B8';
        ctx.fillRect(2, 16.5, s.pw - 4, 2.6);
        ctx.restore();

        ctx.restore();
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [loadLevel, showFlash]);

  // Update aspect immediately when rotated toggle changes
  const mountedRef = useRef(false);
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    const s = stateRef.current;
    const naturalWide = s.cw / Math.max(1, s.ch) >= 1.12 && s.cw >= 530;
    const effective = rotated ? !naturalWide : naturalWide;
    setIsWide(effective);
    showFlash(effective ? 'WIDE — Bridges closed' : 'NARROW — Ladders extended');
  }, [rotated, showFlash]);

  const setVirtualKey = (key: string, down: boolean) => {
    if (down) stateRef.current.keysDown.add(key);
    else stateRef.current.keysDown.delete(key);
  };

  const currentLevel = LEVELS[levelIdx];

  const handleToggleMode = (target: 'wide' | 'narrow') => {
    if (canResizeWindow && onRequestResize) {
      setRotated(false);
      onRequestResize(target);
    } else {
      setRotated((r) => !r);
    }
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#081524] text-[#EAF2F8]">
      {/* Header */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2"
        style={{
          background: 'rgba(13, 32, 52, 0.88)',
          borderBottom: '1px solid rgba(234, 242, 248, 0.1)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="font-display rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style={{ background: 'rgba(242, 197, 124, 0.18)', color: '#F2C57C' }}
          >
            ASPECT
          </span>
          <span className="truncate text-xs font-medium text-[#EAF2F8]">{currentLevel.name}</span>
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
            style={{
              background: isWide ? 'rgba(40, 194, 184, 0.18)' : 'rgba(242, 197, 124, 0.18)',
              color: isWide ? '#28C2B8' : '#F2C57C',
            }}
          >
            {isWide ? 'Wide · Bridges' : 'Narrow · Ladders'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleToggleMode('wide')}
            className="flex h-7 cursor-pointer items-center gap-1 rounded-lg px-2 text-[11px] font-medium transition"
            style={{
              background: isWide ? 'rgba(40, 194, 184, 0.2)' : 'rgba(255,255,255,0.06)',
              color: isWide ? '#6BE3DA' : '#9EB8CE',
              border: '1px solid rgba(234,242,248,0.1)',
            }}
            title="Resize window wide to close bridges"
          >
            <LayoutHorizontalIcon size={13} />
            <span>Wide</span>
          </button>
          <button
            type="button"
            onClick={() => handleToggleMode('narrow')}
            className="flex h-7 cursor-pointer items-center gap-1 rounded-lg px-2 text-[11px] font-medium transition"
            style={{
              background: !isWide ? 'rgba(242, 197, 124, 0.22)' : 'rgba(255,255,255,0.06)',
              color: !isWide ? '#F2C57C' : '#9EB8CE',
              border: '1px solid rgba(234,242,248,0.1)',
            }}
            title="Resize window narrow to extend ladders"
          >
            <LayoutVerticalIcon size={13} />
            <span>Narrow</span>
          </button>
          <button
            type="button"
            onClick={() => loadLevel(levelIdx)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#9EB8CE] transition hover:bg-white/10 hover:text-white"
            title="Reset stage (R)"
            aria-label="Reset stage"
          >
            <ReloadIcon size={13} />
          </button>
        </div>
      </div>

      {/* Canvas area */}
      <div ref={containerRef} className="relative flex-1 min-h-0 w-full select-none">
        <canvas ref={canvasRef} className="block h-full w-full" />

        {/* Subtle hint bar */}
        <div className="pointer-events-none absolute top-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px]">
          <span
            className="truncate rounded-full px-2.5 py-0.5 text-[#A5BFD4]"
            style={{ background: 'rgba(8, 20, 34, 0.72)' }}
          >
            {currentLevel.hint}
          </span>
          {currentLevel.keys.length > 0 && (
            <span
              className="shrink-0 rounded-full px-2.5 py-0.5 font-semibold text-[#F2C57C] tabular-nums"
              style={{ background: 'rgba(8, 20, 34, 0.78)' }}
            >
              Keys {keysCollected}/{currentLevel.keys.length}
            </span>
          )}
        </div>

        {/* Mode shift toast */}
        {flashMsg && (
          <div className="pointer-events-none absolute top-11 left-1/2 -translate-x-1/2">
            <div
              className="anim-pop font-display rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap"
              style={{
                background: 'rgba(11, 30, 51, 0.92)',
                border: '1px solid rgba(234, 242, 248, 0.18)',
                color: '#EAF2F8',
              }}
            >
              {flashMsg}
            </div>
          </div>
        )}

        {/* Stage selector & touch controls at bottom */}
        <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {(['arrowleft', 'arrowup', 'arrowdown', 'arrowright'] as const).map((k) => {
              const label =
                k === 'arrowleft' ? 'L' : k === 'arrowright' ? 'R' : k === 'arrowup' ? 'U' : 'D';
              return (
                <button
                  key={k}
                  type="button"
                  onPointerDown={() => setVirtualKey(k, true)}
                  onPointerUp={() => setVirtualKey(k, false)}
                  onPointerLeave={() => setVirtualKey(k, false)}
                  onPointerCancel={() => setVirtualKey(k, false)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-xs font-semibold text-[#EAF2F8] transition active:scale-95"
                  style={{
                    background: 'rgba(18, 39, 63, 0.85)',
                    border: '1px solid rgba(234, 242, 248, 0.16)',
                  }}
                  aria-label={`Move ${label}`}
                >
                  {k === 'arrowleft' && (
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                      <path d="M10 4L6 8l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                  {k === 'arrowright' && (
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                      <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                  {k === 'arrowup' && (
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                      <path d="M4 10l4-4 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                  {k === 'arrowdown' && (
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            {LEVELS.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => loadLevel(i)}
                className="h-7 w-7 cursor-pointer rounded-lg text-[11px] font-semibold transition"
                style={{
                  background: levelIdx === i ? 'rgba(40, 194, 184, 0.24)' : 'rgba(18, 39, 63, 0.72)',
                  color: levelIdx === i ? '#28C2B8' : '#9EB8CE',
                  border: '1px solid rgba(234, 242, 248, 0.12)',
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>

        {/* All stages cleared */}
        {wonAll && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#040c16]/70 p-4">
            <div
              className="anim-pop max-w-xs rounded-2xl px-6 py-5 text-center"
              style={{
                background: '#0F243B',
                border: '1px solid rgba(40, 194, 184, 0.4)',
                boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
              }}
            >
              <div className="font-display text-lg font-semibold text-[#28C2B8]">
                Every aspect cleared!
              </div>
              <p className="mt-1.5 text-xs text-[#9EB8CE]">
                You solved all 3 resize-reactive puzzles. Orca never breaks its layout — and neither did you.
              </p>
              <button
                type="button"
                onClick={() => loadLevel(0)}
                className="mt-4 cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition hover:brightness-110"
                style={{ background: '#28C2B8', color: '#062129' }}
              >
                Play again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
