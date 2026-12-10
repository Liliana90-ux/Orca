import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ReloadIcon, SoundOffIcon, SoundOnIcon, WifiIcon } from './Icons';

interface EchoGameProps {
  onReconnect: () => void;
  highScore: number;
  onUpdateHighScore: (score: number) => void;
  compact?: boolean;
}

interface Fish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  golden: boolean;
  collected: boolean;
  reveal: number; // 0..1 glow when hit by sonar
  phase: number;
}

interface SonarPing {
  x: number;
  y: number;
  age: number; // seconds
  duration: number;
  maxRadius: number;
}

interface Ripple {
  x: number;
  y: number;
  age: number;
  color: string;
}

interface Rock {
  x: number;
  y: number;
  r: number;
}

export const EchoGame: React.FC<EchoGameProps> = ({
  onReconnect,
  highScore,
  onUpdateHighScore,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [score, setScore] = useState(0);
  const [pingsLeft, setPingsLeft] = useState(8);
  const [level, setLevel] = useState(1);
  const [fishLeft, setFishLeft] = useState(6);
  const [status, setStatus] = useState<'ready' | 'playing' | 'levelup' | 'gameover'>('ready');
  const [muted, setMuted] = useState(false);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const highScoreRef = useRef(highScore);
  highScoreRef.current = highScore;
  const onUpdateHighScoreRef = useRef(onUpdateHighScore);
  onUpdateHighScoreRef.current = onUpdateHighScore;

  const gameRef = useRef({
    width: 640,
    height: 380,
    playerX: 320,
    playerY: 190,
    vx: 0,
    vy: 0,
    angle: 0,
    targetX: null as number | null,
    targetY: null as number | null,
    keys: new Set<string>(),
    pings: [] as SonarPing[],
    fish: [] as Fish[],
    rocks: [] as Rock[],
    ripples: [] as Ripple[],
    pingsLeft: 8,
    score: 0,
    level: 1,
    status: 'ready' as 'ready' | 'playing' | 'levelup' | 'gameover',
    emptyTimer: 0,
    levelTimer: 0,
    time: 0,
  });

  const playTone = useCallback((freq: number, endFreq: number, dur: number, vol = 0.08) => {
    if (mutedRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const now = ctx.currentTime;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Ignore audio restrictions in sandboxed previews
    }
  }, []);

  const spawnLevel = useCallback((lvl: number, resetScore: boolean) => {
    const g = gameRef.current;
    const w = Math.max(280, g.width);
    const h = Math.max(220, g.height);
    if (resetScore) {
      g.score = 0;
      g.playerX = w / 2;
      g.playerY = h / 2;
      g.vx = 0;
      g.vy = 0;
      g.targetX = null;
      g.targetY = null;
      g.pingsLeft = 8;
      setScore(0);
    } else {
      g.pingsLeft = Math.min(12, g.pingsLeft + 5);
    }
    g.level = lvl;
    g.emptyTimer = 0;
    g.pings = [];
    g.ripples = [];

    const fishCount = 5 + Math.min(5, lvl);
    const fish: Fish[] = [];
    const margin = 42;
    for (let i = 0; i < fishCount; i++) {
      let fx = margin + Math.random() * (w - margin * 2);
      let fy = margin + Math.random() * (h - margin * 2);
      // Avoid spawning right on top of orca
      if (Math.hypot(fx - g.playerX, fy - g.playerY) < 75) {
        fx = g.playerX > w / 2 ? margin + Math.random() * (w * 0.3) : w - margin - Math.random() * (w * 0.3);
        fy = margin + Math.random() * (h - margin * 2);
      }
      const speed = 18 + Math.random() * 18;
      const dir = Math.random() * Math.PI * 2;
      fish.push({
        x: fx,
        y: fy,
        vx: Math.cos(dir) * speed,
        vy: Math.sin(dir) * speed,
        radius: 8,
        golden: i === 0,
        collected: false,
        reveal: 0,
        phase: Math.random() * Math.PI * 2,
      });
    }
    g.fish = fish;

    const rocks: Rock[] = [];
    for (let i = 0; i < 6; i++) {
      rocks.push({
        x: 35 + Math.random() * (w - 70),
        y: 35 + Math.random() * (h - 70),
        r: 12 + Math.random() * 16,
      });
    }
    g.rocks = rocks;

    setLevel(lvl);
    setPingsLeft(g.pingsLeft);
    setFishLeft(fish.length);
  }, []);

  const triggerPing = useCallback(() => {
    const g = gameRef.current;
    if (g.status === 'gameover') {
      g.status = 'playing';
      setStatus('playing');
      spawnLevel(1, true);
    } else if (g.status === 'ready') {
      g.status = 'playing';
      setStatus('playing');
    }
    if (g.status !== 'playing' || g.pingsLeft <= 0) return;

    g.pingsLeft -= 1;
    g.emptyTimer = 0;
    setPingsLeft(g.pingsLeft);
    const maxR = Math.min(360, Math.max(g.width, g.height) * 0.62);
    g.pings.push({
      x: g.playerX,
      y: g.playerY,
      age: 0,
      duration: 1.15,
      maxRadius: maxR,
    });
    playTone(920, 460, 0.48, 0.075);
  }, [playTone, spawnLevel]);

  const restartGame = useCallback(() => {
    const g = gameRef.current;
    g.status = 'playing';
    setStatus('playing');
    spawnLevel(1, true);
    // Fire an initial subtle welcome ping without wasting a player ping
    g.pings.push({
      x: g.playerX,
      y: g.playerY,
      age: 0,
      duration: 1.05,
      maxRadius: Math.min(300, Math.max(g.width, g.height) * 0.5),
    });
    playTone(880, 440, 0.42, 0.06);
  }, [playTone, spawnLevel]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(260, Math.floor(rect.width));
      const h = Math.max(220, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const g = gameRef.current;
      const prevW = g.width || w;
      const prevH = g.height || h;
      g.width = w;
      g.height = h;
      g.playerX = Math.max(24, Math.min(w - 24, g.playerX * (w / prevW)));
      g.playerY = Math.max(24, Math.min(h - 24, g.playerY * (h / prevH)));
      for (const f of g.fish) {
        f.x = Math.max(24, Math.min(w - 24, f.x * (w / prevW)));
        f.y = Math.max(24, Math.min(h - 24, f.y * (h / prevH)));
      }
    };

    updateSize();
    spawnLevel(1, true);

    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        e.preventDefault();
        gameRef.current.keys.add(k);
        gameRef.current.targetX = null;
        gameRef.current.targetY = null;
        if (gameRef.current.status === 'ready') {
          gameRef.current.status = 'playing';
          setStatus('playing');
        }
      } else if (e.code === 'Space') {
        e.preventDefault();
        triggerPing();
      } else if (k === 'r') {
        restartGame();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      gameRef.current.keys.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = gameRef.current;
      g.time += dt;

      // Movement
      let ix = 0;
      let iy = 0;
      if (g.keys.has('arrowleft') || g.keys.has('a')) ix -= 1;
      if (g.keys.has('arrowright') || g.keys.has('d')) ix += 1;
      if (g.keys.has('arrowup') || g.keys.has('w')) iy -= 1;
      if (g.keys.has('arrowdown') || g.keys.has('s')) iy += 1;

      const maxSpeed = 195;
      if (ix !== 0 || iy !== 0) {
        const len = Math.hypot(ix, iy);
        g.vx += ((ix / len) * maxSpeed - g.vx) * Math.min(1, dt * 9);
        g.vy += ((iy / len) * maxSpeed - g.vy) * Math.min(1, dt * 9);
      } else if (g.targetX !== null && g.targetY !== null && g.status === 'playing') {
        const dx = g.targetX - g.playerX;
        const dy = g.targetY - g.playerY;
        const dist = Math.hypot(dx, dy);
        if (dist > 8) {
          const spd = Math.min(maxSpeed, dist * 4.2);
          g.vx += ((dx / dist) * spd - g.vx) * Math.min(1, dt * 8);
          g.vy += ((dy / dist) * spd - g.vy) * Math.min(1, dt * 8);
        } else {
          g.targetX = null;
          g.targetY = null;
        }
      } else {
        g.vx *= Math.pow(0.08, dt);
        g.vy *= Math.pow(0.08, dt);
      }

      if (g.status === 'playing' || g.status === 'levelup') {
        g.playerX = Math.max(20, Math.min(g.width - 20, g.playerX + g.vx * dt));
        g.playerY = Math.max(20, Math.min(g.height - 20, g.playerY + g.vy * dt));
        if (Math.hypot(g.vx, g.vy) > 8) {
          const desired = Math.atan2(g.vy, g.vx);
          let diff = desired - g.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          g.angle += diff * Math.min(1, dt * 11);
        }
      }

      // Update sonar pings
      for (const p of g.pings) {
        p.age += dt;
      }
      g.pings = g.pings.filter((p) => p.age < p.duration);

      // Update ripples
      for (const r of g.ripples) {
        r.age += dt;
      }
      g.ripples = g.ripples.filter((r) => r.age < 0.75);

      // Update fish
      let remaining = 0;
      for (const f of g.fish) {
        if (f.collected) continue;
        remaining += 1;
        f.phase += dt * 4.5;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.x < 26 || f.x > g.width - 26) f.vx *= -1;
        if (f.y < 26 || f.y > g.height - 26) f.vy *= -1;
        f.x = Math.max(22, Math.min(g.width - 22, f.x));
        f.y = Math.max(22, Math.min(g.height - 22, f.y));

        // Sonar illumination
        let lit = 0;
        for (const p of g.pings) {
          const prog = p.age / p.duration;
          const radius = prog * p.maxRadius;
          const dist = Math.hypot(f.x - p.x, f.y - p.y);
          if (dist <= radius + 12) {
            const fade = Math.max(0, 1 - prog);
            lit = Math.max(lit, fade * 1.15);
          }
        }
        // Very close proximity sense
        const pDist = Math.hypot(f.x - g.playerX, f.y - g.playerY);
        if (pDist < 34) {
          lit = Math.max(lit, (1 - pDist / 34) * 0.75);
        }
        f.reveal = lit > f.reveal ? Math.min(1, lit) : Math.max(0, f.reveal - dt * 0.92);

        // Catch check
        if (g.status === 'playing' && pDist < 24) {
          f.collected = true;
          remaining -= 1;
          const pts = f.golden ? 25 : 10;
          g.score += pts;
          setScore(g.score);
          if (g.score > highScoreRef.current) {
            onUpdateHighScoreRef.current(g.score);
          }
          if (f.golden) {
            g.pingsLeft = Math.min(12, g.pingsLeft + 2);
            setPingsLeft(g.pingsLeft);
            playTone(620, 1180, 0.25, 0.08);
          } else {
            playTone(540, 880, 0.18, 0.065);
          }
          g.ripples.push({
            x: f.x,
            y: f.y,
            age: 0,
            color: f.golden ? '#F2C57C' : '#28C2B8',
          });
          setFishLeft(remaining);
        }
      }

      if (g.status === 'playing' && remaining === 0) {
        g.status = 'levelup';
        g.levelTimer = 1.25;
        setStatus('levelup');
        playTone(523, 1046, 0.36, 0.08);
      } else if (g.status === 'levelup') {
        g.levelTimer -= dt;
        if (g.levelTimer <= 0) {
          g.status = 'playing';
          setStatus('playing');
          spawnLevel(g.level + 1, false);
        }
      } else if (g.status === 'playing' && g.pingsLeft === 0 && g.pings.length === 0) {
        g.emptyTimer += dt;
        if (g.emptyTimer > 2.1) {
          g.status = 'gameover';
          setStatus('gameover');
        }
      }

      // RENDER
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Pitch-black abyssal water
        ctx.fillStyle = '#02050A';
        ctx.fillRect(0, 0, g.width, g.height);

        // Sonar illuminated areas (~1s)
        for (const p of g.pings) {
          const prog = p.age / p.duration;
          const fade = Math.max(0, 1 - prog);
          const radius = Math.max(12, prog * p.maxRadius);

          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
          grad.addColorStop(0, `rgba(19, 86, 102, ${0.42 * fade})`);
          grad.addColorStop(0.65, `rgba(40, 194, 184, ${0.22 * fade})`);
          grad.addColorStop(0.94, `rgba(40, 194, 184, ${0.45 * fade})`);
          grad.addColorStop(1, 'rgba(40, 194, 184, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.fill();

          // Crisp sonar ring
          ctx.strokeStyle = `rgba(104, 232, 224, ${0.85 * fade})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.stroke();

          // Subtle reef silhouettes revealed by sonar
          ctx.save();
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.clip();
          ctx.fillStyle = `rgba(9, 32, 48, ${0.72 * fade})`;
          for (const rock of g.rocks) {
            ctx.beginPath();
            ctx.ellipse(rock.x, rock.y, rock.r * 1.2, rock.r * 0.78, 0.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Catch ripples
        for (const r of g.ripples) {
          const prog = r.age / 0.75;
          ctx.strokeStyle = r.color;
          ctx.globalAlpha = Math.max(0, 1 - prog);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(r.x, r.y, 8 + prog * 28, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Revealed fish
        for (const f of g.fish) {
          if (f.collected || f.reveal <= 0.02) continue;
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(Math.atan2(f.vy, f.vx));
          ctx.globalAlpha = Math.min(1, f.reveal);
          const color = f.golden ? '#F2C57C' : '#6CE6DD';

          // Soft halo
          ctx.fillStyle = f.golden ? 'rgba(242,197,124,0.28)' : 'rgba(40,194,184,0.22)';
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fill();

          // Fish body
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(0, 0, 8.5, 4.8, 0, 0, Math.PI * 2);
          ctx.fill();
          // Tail
          const wag = Math.sin(f.phase) * 2.2;
          ctx.beginPath();
          ctx.moveTo(-7, 0);
          ctx.lineTo(-13, -4.5 + wag);
          ctx.lineTo(-13, 4.5 + wag);
          ctx.closePath();
          ctx.fill();
          // Eye
          ctx.fillStyle = '#04121F';
          ctx.beginPath();
          ctx.arc(4, -1.1, 1.2, 0, Math.PI * 2);
          ctx.fill();

          if (f.golden) {
            ctx.rotate(-Math.atan2(f.vy, f.vx));
            ctx.fillStyle = '#F2C57C';
            ctx.font = '600 9px Manrope, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('+2 ping', 0, -13);
          }
          ctx.restore();
        }

        // Soft personal halo around the player's orca so it stays readable in pitch black
        const halo = ctx.createRadialGradient(g.playerX, g.playerY, 2, g.playerX, g.playerY, 34);
        halo.addColorStop(0, 'rgba(40, 194, 184, 0.22)');
        halo.addColorStop(1, 'rgba(40, 194, 184, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(g.playerX, g.playerY, 34, 0, Math.PI * 2);
        ctx.fill();

        // Draw little orca
        ctx.save();
        ctx.translate(g.playerX, g.playerY);
        ctx.rotate(g.angle);
        const tailWag = Math.sin(g.time * 7) * 3.5;

        // Tail
        ctx.fillStyle = '#28C2B8';
        ctx.beginPath();
        ctx.moveTo(-13, 0);
        ctx.lineTo(-22, -6 + tailWag);
        ctx.lineTo(-20, 0 + tailWag * 0.4);
        ctx.lineTo(-22, 6 + tailWag);
        ctx.closePath();
        ctx.fill();

        // Flippers
        ctx.fillStyle = '#183B5E';
        ctx.beginPath();
        ctx.ellipse(-1, -9, 4, 6, 0.5, 0, Math.PI * 2);
        ctx.ellipse(-1, 9, 4, 6, -0.5, 0, Math.PI * 2);
        ctx.fill();

        // Body
        ctx.fillStyle = '#142F4C';
        ctx.strokeStyle = '#6BE3DA';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Signature white eye patches
        ctx.fillStyle = '#EAF2F8';
        ctx.beginPath();
        ctx.ellipse(6.5, -4, 3.2, 1.5, 0.3, 0, Math.PI * 2);
        ctx.ellipse(6.5, 4, 3.2, 1.5, -0.3, 0, Math.PI * 2);
        ctx.fill();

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
  }, [playTone, restartGame, spawnLevel, triggerPing]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    gameRef.current.targetX = x;
    gameRef.current.targetY = y;
    triggerPing();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.buttons === 1 || e.pointerType === 'touch') {
      const rect = e.currentTarget.getBoundingClientRect();
      gameRef.current.targetX = e.clientX - rect.left;
      gameRef.current.targetY = e.clientY - rect.top;
    }
  };

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden"
      style={{ background: '#040911', color: '#EAF2F8' }}
    >
      {/* Clean top offline bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
        style={{
          background: 'rgba(11, 30, 51, 0.72)',
          borderBottom: '1px solid rgba(234, 242, 248, 0.09)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="font-display rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style={{ background: 'rgba(40, 194, 184, 0.16)', color: '#28C2B8' }}
          >
            ECHO
          </span>
          <span className="truncate text-xs text-[#9EB8CE]">
            {compact ? 'Offline' : 'You are offline — steer with WASD / arrows or click to sonar ping'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#9EB8CE] transition hover:bg-white/10 hover:text-white"
            title={muted ? 'Unmute sonar sound' : 'Mute sonar sound'}
            aria-label={muted ? 'Unmute sonar sound' : 'Mute sonar sound'}
          >
            {muted ? <SoundOffIcon size={14} /> : <SoundOnIcon size={14} />}
          </button>
          <button
            type="button"
            onClick={restartGame}
            className="flex h-7 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[#EAF2F8] transition hover:bg-white/10"
            style={{ border: '1px solid rgba(234, 242, 248, 0.12)' }}
          >
            <ReloadIcon size={12} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onReconnect}
            className="flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition hover:brightness-110"
            style={{ background: '#28C2B8', color: '#062129' }}
          >
            <WifiIcon size={13} />
            <span>Go Online</span>
          </button>
        </div>
      </div>

      {/* Pitch-black sonar canvas */}
      <div ref={containerRef} className="relative flex-1 min-h-0 w-full select-none">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          className="block h-full w-full cursor-crosshair touch-none"
        />

        {/* Minimal floating HUD */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          <div className="flex items-center gap-2">
            <div
              className="rounded-full px-3 py-1"
              style={{
                background: 'rgba(11, 30, 51, 0.72)',
                border: '1px solid rgba(40, 194, 184, 0.28)',
              }}
            >
              <span className="text-[#88A7BF]">Pings </span>
              <span
                className="font-semibold"
                style={{ color: pingsLeft <= 2 ? '#F2C57C' : '#28C2B8' }}
              >
                {pingsLeft}
              </span>
            </div>
            <div
              className="rounded-full px-3 py-1"
              style={{
                background: 'rgba(11, 30, 51, 0.72)',
                border: '1px solid rgba(234, 242, 248, 0.12)',
              }}
            >
              <span className="text-[#88A7BF]">Fish </span>
              <span className="font-semibold text-[#EAF2F8]">{fishLeft}</span>
            </div>
          </div>

          <div
            className="rounded-full px-3 py-1"
            style={{
              background: 'rgba(11, 30, 51, 0.72)',
              border: '1px solid rgba(234, 242, 248, 0.12)',
            }}
          >
            <span className="text-[#88A7BF]">Lv {level} · </span>
            <span className="font-semibold text-[#EAF2F8]">{score}</span>
            {highScore > 0 && <span className="text-[#7291AC]"> · Best {highScore}</span>}
          </div>
        </div>

        {/* Ready prompt */}
        {status === 'ready' && (
          <div className="pointer-events-none absolute inset-0 flex items-start justify-center p-4 pt-14">
            <div
              className="anim-pop max-w-xs rounded-2xl px-6 py-5 text-center"
              style={{
                background: 'rgba(8, 22, 38, 0.82)',
                border: '1px solid rgba(40, 194, 184, 0.28)',
                backdropFilter: 'blur(8px)',
              }}
            >
              <div className="font-display text-xl font-semibold text-[#EAF2F8]">Echo</div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9EB8CE]">
                Press <strong className="text-[#28C2B8]">Space</strong> or{' '}
                <strong className="text-[#28C2B8]">click anywhere</strong> to send a sonar ping that
                lights the deep for ~1 second. Collect every fish before your pings run out.
              </p>
              <div className="mt-3 inline-block rounded-full bg-[#28C2B8]/15 px-3 py-1 text-[11px] font-medium text-[#28C2B8]">
                Golden fish restore +2 pings
              </div>
            </div>
          </div>
        )}

        {/* Level cleared banner */}
        {status === 'levelup' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div
              className="anim-pop font-display rounded-full px-5 py-2 text-sm font-semibold"
              style={{
                background: 'rgba(11, 30, 51, 0.9)',
                border: '1px solid rgba(40, 194, 184, 0.45)',
                color: '#28C2B8',
              }}
            >
              Depth {level} clear! +5 sonar pings
            </div>
          </div>
        )}

        {/* Game over card */}
        {status === 'gameover' && (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div
              className="anim-pop max-w-xs rounded-2xl px-6 py-5 text-center"
              style={{
                background: 'rgba(8, 22, 38, 0.92)',
                border: '1px solid rgba(242, 197, 124, 0.35)',
                backdropFilter: 'blur(10px)',
              }}
            >
              <div className="font-display text-lg font-semibold text-[#F2C57C]">Out of pings</div>
              <p className="mt-1 text-xs text-[#9EB8CE]">
                Final score: <strong className="text-[#EAF2F8]">{score}</strong> (Depth {level})
              </p>
              <button
                type="button"
                onClick={restartGame}
                className="mt-4 cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition hover:brightness-110"
                style={{ background: '#28C2B8', color: '#062129' }}
              >
                Dive again
              </button>
            </div>
          </div>
        )}

        {/* Bottom quick-ping button for touch/mouse comfort */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
          <button
            type="button"
            onClick={triggerPing}
            disabled={status === 'playing' && pingsLeft <= 0}
            className="cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition active:scale-95 disabled:opacity-40"
            style={{
              background: 'rgba(40, 194, 184, 0.16)',
              color: '#6BE3DA',
              border: '1px solid rgba(40, 194, 184, 0.38)',
            }}
          >
            Sonar Ping (Space)
          </button>
        </div>
      </div>
    </div>
  );
};
