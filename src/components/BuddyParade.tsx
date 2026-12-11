import React from 'react';
import { BuddyAvatar } from './BuddyAvatar';
import { BuddyId } from '../types/orca';

const PARADE_ORDER: BuddyId[] = ['pod', 'nimbus', 'bolt', 'mika'];

export const BuddyParade: React.FC<{ active: boolean }> = ({ active }) => {
  if (!active) return null;
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-50 h-14 overflow-hidden"
      aria-live="polite"
      aria-label="Buddy parade across the tab bar"
    >
      <div className="anim-parade-track absolute top-0.5 flex items-end gap-2.5 pt-0.5">
        {PARADE_ORDER.map((id, i) => (
          <div
            key={id}
            className="anim-parade-step flex flex-col items-center"
            style={{ animationDelay: `${i * 0.11}s` }}
          >
            <BuddyAvatar buddy={id} mood="happy" size={44} animate={false} />
          </div>
        ))}
        <span
          className="font-display mb-2.5 ml-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap"
          style={{
            background: 'var(--bg-elevated)',
            color: 'var(--accent)',
            border: '1px solid var(--border-strong)',
            boxShadow: 'var(--shadow-soft)',
          }}
        >
          Pod parade!
        </span>
      </div>
    </div>
  );
};

const CONFETTI_PIECES = [
  { dx: '-120px', dy: '140px', rot: '280deg', color: '#28C2B8', x: 48, delay: 0, w: 8, h: 4 },
  { dx: '-82px', dy: '175px', rot: '-240deg', color: '#F2C57C', x: 50, delay: 0.04, w: 7, h: 7 },
  { dx: '-34px', dy: '190px', rot: '340deg', color: '#F3A2BE', x: 52, delay: 0.08, w: 9, h: 4 },
  { dx: '22px', dy: '185px', rot: '-310deg', color: '#67A9FF', x: 54, delay: 0.02, w: 7, h: 5 },
  { dx: '76px', dy: '165px', rot: '260deg', color: '#28C2B8', x: 56, delay: 0.06, w: 8, h: 4 },
  { dx: '128px', dy: '138px', rot: '-290deg', color: '#F2C57C', x: 58, delay: 0.1, w: 6, h: 6 },
  { dx: '-148px', dy: '105px', rot: '210deg', color: '#67A9FF', x: 44, delay: 0.12, w: 8, h: 4 },
  { dx: '154px', dy: '110px', rot: '-220deg', color: '#F3A2BE', x: 60, delay: 0.05, w: 8, h: 4 },
  { dx: '-56px', dy: '132px', rot: '380deg', color: '#EAF2F8', x: 49, delay: 0.15, w: 6, h: 6 },
  { dx: '52px', dy: '140px', rot: '-350deg', color: '#EAF2F8', x: 53, delay: 0.14, w: 7, h: 4 },
  { dx: '-12px', dy: '210px', rot: '295deg', color: '#28C2B8', x: 50, delay: 0.18, w: 6, h: 6 },
  { dx: '96px', dy: '198px', rot: '-275deg', color: '#F2C57C', x: 55, delay: 0.16, w: 8, h: 4 },
];

export const ConfettiOverlay: React.FC<{ active: boolean; milestone: number }> = ({
  active,
  milestone,
}) => {
  if (!active) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-50 overflow-hidden">
      {CONFETTI_PIECES.map((p, i) => (
        <span
          key={i}
          className="absolute top-16 rounded-sm"
          style={
            {
              left: `${p.x}%`,
              width: p.w,
              height: p.h,
              backgroundColor: p.color,
              '--dx': p.dx,
              '--dy': p.dy,
              '--rot': p.rot,
              animation: `confettiBurst 1.6s cubic-bezier(0.18, 0.78, 0.36, 1) ${p.delay}s forwards`,
            } as React.CSSProperties
          }
        />
      ))}
      <div className="anim-pop absolute top-20 left-1/2 -translate-x-1/2">
        <div
          className="font-display flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap"
          style={{
            background: 'var(--bg-elevated)',
            color: 'var(--warm)',
            border: '1px solid var(--border-strong)',
            boxShadow: 'var(--shadow-popover)',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="M10 2.5L4 4.9v4.6c0 4 2.55 6.9 6 8 3.45-1.1 6-4 6-8V4.9L10 2.5z"
              fill="var(--warm-soft)"
              stroke="var(--warm)"
              strokeWidth="1.7"
            />
            <path d="M7.3 10.1l1.9 1.9 3.6-3.7" stroke="var(--warm)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>{milestone} ads blocked — clean seas!</span>
        </div>
      </div>
    </div>
  );
};

export const WaterSplashOverlay: React.FC<{ active: boolean }> = ({ active }) => {
  if (!active) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex h-40 items-end justify-center overflow-hidden">
      {/* Pod diving off-screen */}
      <div className="anim-dive absolute bottom-10">
        <BuddyAvatar buddy="pod" mood="happy" size={76} animate={false} />
      </div>
      {/* Splash ripples & droplets */}
      <svg
        width="220"
        height="92"
        viewBox="0 0 220 92"
        fill="none"
        className="mb-1"
        aria-hidden="true"
      >
        <ellipse
          cx="110"
          cy="78"
          rx="44"
          ry="10"
          stroke="var(--accent)"
          strokeWidth="2.4"
          style={{
            transformOrigin: '110px 78px',
            animation: 'splashRing 1.2s ease-out 0.65s both',
          }}
        />
        <ellipse
          cx="110"
          cy="78"
          rx="32"
          ry="8"
          stroke="#EAF2F8"
          strokeWidth="1.6"
          style={{
            transformOrigin: '110px 78px',
            animation: 'splashRing 1.05s ease-out 0.8s both',
          }}
        />
        <circle
          cx="96"
          cy="72"
          r="5"
          fill="var(--accent)"
          style={{ animation: 'splashDropLeft 0.9s ease-out 0.62s both' }}
        />
        <circle
          cx="110"
          cy="70"
          r="6"
          fill="#EAF2F8"
          style={{ animation: 'splashDropCenter 0.95s ease-out 0.6s both' }}
        />
        <circle
          cx="124"
          cy="72"
          r="5"
          fill="var(--accent)"
          style={{ animation: 'splashDropRight 0.9s ease-out 0.64s both' }}
        />
      </svg>
    </div>
  );
};
