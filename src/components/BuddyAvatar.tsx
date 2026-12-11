import React from 'react';
import { BuddyId, BuddyMood } from '../types/orca';

interface BuddyAvatarProps {
  buddy: BuddyId;
  mood?: BuddyMood;
  size?: number;
  className?: string;
  animate?: boolean;
  reactionKey?: number;
}

const PartyHat: React.FC<{ x: number; y: number; tilt?: number }> = ({ x, y, tilt = -10 }) => (
  <g transform={`translate(${x}, ${y}) rotate(${tilt})`}>
    <path d="M0 16 L8 0 L16 16 Z" fill="#F2C57C" stroke="#223247" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M4.2 8.5 L12.2 10.2" stroke="#28C2B8" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M2.2 13 L13.8 14.3" stroke="#F3A2BE" strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="8" cy="0" r="2.6" fill="#28C2B8" stroke="#223247" strokeWidth="1" />
  </g>
);

const DownloadBadge: React.FC = () => (
  <g transform="translate(68, 12)">
    <rect x="0" y="0" width="20" height="20" rx="6" fill="var(--accent)" stroke="var(--bg-chrome)" strokeWidth="1.8" />
    <path d="M10 4.5v8M6.6 9.6L10 13l3.4-3.4M5.6 15.6h8.8" stroke="var(--accent-ink)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const OfflineBadge: React.FC = () => (
  <g transform="translate(67, 10)">
    <circle cx="10" cy="10" r="9.5" fill="var(--bg-elevated)" stroke="var(--warm)" strokeWidth="1.6" />
    <path d="M5.5 5.5l9 9" stroke="var(--warm)" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M6.8 10.6a4.4 4.4 0 0 1 3.5-1.1M10.4 7.3a6.5 6.5 0 0 1 3.7 1.6" stroke="var(--text-secondary)" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="10" cy="13.5" r="1.1" fill="var(--warm)" />
  </g>
);

const PodSvg: React.FC<{ mood: BuddyMood; animate: boolean }> = ({ mood, animate }) => {
  const isHappy = mood === 'happy' || mood === 'celebrate';
  const isSadOrFlop = mood === 'flop' || mood === 'offline';
  return (
    <svg viewBox="0 0 96 96" width="100%" height="100%" fill="none" aria-hidden="true">
      {/* Gentle shadow */}
      <ellipse cx="48" cy="83" rx="25" ry="5.5" fill="rgba(4, 14, 26, 0.28)" />

      {/* Tiny water spout bubble on happy/celebrate/idle */}
      {(isHappy || mood === 'idle') && (
        <g className={animate ? 'anim-zzz' : undefined} opacity={isHappy ? 0.95 : 0.65}>
          <circle cx="46" cy="18" r="2.7" fill="#6BE3DA" />
          <circle cx="52" cy="13" r="1.9" fill="#EAF2F8" />
        </g>
      )}

      {/* Tail fluke */}
      <g className={animate && mood !== 'flop' ? 'anim-tail' : undefined}>
        <path
          d="M71 57c8-5 14-12 16-10 2 3-3 10-7 13 5 2 9 6 7 9-2 2-9-1-16-6z"
          fill="#20476E"
          stroke="#0A1A2B"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      </g>

      {/* Dorsal fin */}
      <path
        d="M47 32c2-11 7-15 11-15 1 6 3 11 7 16z"
        fill="#244E78"
        stroke="#0A1A2B"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />

      {/* Back flipper */}
      <path
        d="M32 64c-6 5-9 10-6 12 4 2 10-2 13-7z"
        fill="#193A5C"
        stroke="#0A1A2B"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Main chibi body */}
      <path
        d="M17 55c0-16.5 13.5-27 31.5-27 17.5 0 28.5 11.5 28.5 25.5 0 13-11 22.5-30.5 22.5-18.5 0-29.5-7.5-29.5-21z"
        fill="#234C75"
        stroke="#091726"
        strokeWidth="2.2"
      />

      {/* Soft top highlight */}
      <path
        d="M26 39c6.5-6.5 16-8.5 25-7.2"
        stroke="#7FB3DB"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Soft cream-white belly */}
      <path
        d="M22 61c6 9 18 13.5 31 12.5 10.5-.8 18-4.5 21-10.5-6.5-1.5-13.5.5-21 1.2-10 .8-19.5-3.2-31-3.2z"
        fill="#EEF5FA"
      />

      {/* Signature white oval eye patch (left/front) */}
      <ellipse cx="38" cy="45.5" rx="7.6" ry="4.6" transform="rotate(-18 38 45.5)" fill="#F3F8FC" />
      {/* Subtle teal-tinted saddle patch behind dorsal */}
      <ellipse cx="64" cy="44" rx="5.5" ry="2.6" transform="rotate(24 64 44)" fill="#28C2B8" opacity="0.48" />

      {/* Front flipper */}
      <path
        d="M49 62c4 6 10 10 14 7 3-2 0-8-6-11z"
        fill="#1E446B"
        stroke="#0A1A2B"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Rosy cheek */}
      <ellipse cx="31.5" cy="58.5" rx="4.2" ry="2.4" fill="#F29CB8" opacity="0.65" />

      {/* Eye expression */}
      <g className={animate && mood === 'idle' ? 'anim-blink' : undefined}>
        {isHappy ? (
          <path
            d="M26.5 53c1.6-3.2 5.4-3.2 7 0"
            stroke="#EAF2F8"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        ) : mood === 'flop' ? (
          <path
            d="M26.8 51.2l5.8 3.6M32.6 51.2l-5.8 3.6"
            stroke="#EAF2F8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        ) : mood === 'offline' ? (
          <>
            <circle cx="30" cy="53" r="3" fill="#EAF2F8" />
            <circle cx="30" cy="53.6" r="1.4" fill="#0B1E33" />
          </>
        ) : (
          <>
            <circle cx="30" cy="52.6" r="3.4" fill="#0A1929" stroke="#EAF2F8" strokeWidth="1.2" />
            <circle cx="29" cy="51.4" r="1.3" fill="#FFFFFF" />
          </>
        )}
      </g>

      {/* Cute mouth */}
      {isHappy ? (
        <path
          d="M20.5 58.2c2.2 3.2 5.6 3.2 7.8.4"
          stroke="#0A1A2B"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : isSadOrFlop ? (
        <path
          d="M21 60.5c1.8-1.4 4-1.4 5.8 0"
          stroke="#0A1A2B"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M20.8 58.6c2 1.8 4.4 1.8 6.2.2"
          stroke="#0A1A2B"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      )}

      {mood === 'celebrate' && <PartyHat x={30} y={14} tilt={-14} />}
      {mood === 'download' && <DownloadBadge />}
      {mood === 'offline' && <OfflineBadge />}
    </svg>
  );
};

const NimbusSvg: React.FC<{ mood: BuddyMood; animate: boolean }> = ({ mood, animate }) => {
  const isHappy = mood === 'happy' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 96 96" width="100%" height="100%" fill="none" aria-hidden="true">
      <ellipse cx="48" cy="83" rx="25" ry="5.5" fill="rgba(16, 12, 10, 0.26)" />

      {/* Curled fluffy tail */}
      <g className={animate && mood !== 'flop' ? 'anim-tail' : undefined}>
        <path
          d="M68 68c11-2 15-9 12-16-2-5-7-5-8-1"
          stroke="#B8AEA3"
          strokeWidth="8.5"
          strokeLinecap="round"
        />
        <path
          d="M72 51c1-2 4-2 6 0"
          stroke="#8C8074"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>

      {/* Left & Right Ears */}
      <path d="M26 39L22 20l16 11z" fill="#CFC6BC" stroke="#453D36" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M27.5 34L25.8 25l8 5.2z" fill="#E6B8AE" />
      <path d="M70 39l4-19-16 11z" fill="#CFC6BC" stroke="#453D36" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M68.5 34l1.7-9-8 5.2z" fill="#E6B8AE" />

      {/* Round cozy loaf body & head */}
      <rect x="20" y="30" width="56" height="47" rx="24" fill="#D5CDC3" stroke="#453D36" strokeWidth="2.4" />

      {/* Cream belly patch */}
      <ellipse cx="48" cy="67" rx="15" ry="9.5" fill="#F4EFE9" />

      {/* Warm cozy scarf */}
      <path
        d="M27 60c13 5 29 5 42 0"
        stroke="#D9A773"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path d="M56 62l4 9" stroke="#C6915B" strokeWidth="5.5" strokeLinecap="round" />

      {/* Tabby forehead stripes */}
      <path d="M43 32v6M48 31v7.5M53 32v6" stroke="#9B8F83" strokeWidth="2.2" strokeLinecap="round" />

      {/* Little paws */}
      <ellipse cx="36" cy="76" rx="6.2" ry="4" fill="#EAE2D9" stroke="#453D36" strokeWidth="1.9" />
      <ellipse cx="60" cy="76" rx="6.2" ry="4" fill="#EAE2D9" stroke="#453D36" strokeWidth="1.9" />

      {/* Cheeks */}
      <ellipse cx="31" cy="52" rx="4" ry="2.2" fill="#E8A29C" opacity="0.6" />
      <ellipse cx="65" cy="52" rx="4" ry="2.2" fill="#E8A29C" opacity="0.6" />

      {/* Whiskers */}
      <path d="M18 49l7 1M19 54l6-.5M78 49l-7 1M77 54l-6-.5" stroke="#6E6358" strokeWidth="1.5" strokeLinecap="round" />

      {/* Eyes */}
      {isHappy ? (
        <>
          <path d="M33 48c2-3.5 6-3.5 8 0" stroke="#3D352E" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M55 48c2-3.5 6-3.5 8 0" stroke="#3D352E" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : mood === 'download' ? (
        <>
          <circle cx="37" cy="47" r="3" fill="#3D352E" />
          <circle cx="36" cy="46" r="1" fill="#FFFFFF" />
          <circle cx="59" cy="47" r="3" fill="#3D352E" />
          <circle cx="58" cy="46" r="1" fill="#FFFFFF" />
        </>
      ) : mood === 'flop' ? (
        <>
          <path d="M34 45.5l6 3.5M40 45.5l-6 3.5" stroke="#3D352E" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M56 45.5l6 3.5M62 45.5l-6 3.5" stroke="#3D352E" strokeWidth="2.1" strokeLinecap="round" />
        </>
      ) : (
        /* Signature sleepy curved-down lids */
        <>
          <path d="M33 47c2.2 2.8 5.8 2.8 8 0" stroke="#3D352E" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M55 47c2.2 2.8 5.8 2.8 8 0" stroke="#3D352E" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}

      {/* Nose & mouth */}
      <path d="M46 50.5h4l-2 2.2z" fill="#D48B88" />
      <path d="M44.5 53.5c1.5 1.5 2.8 1.5 3.5 0 .7 1.5 2 1.5 3.5 0" stroke="#453D36" strokeWidth="1.7" strokeLinecap="round" />

      {/* Floating little z when idle */}
      {mood === 'idle' && (
        <g className={animate ? 'anim-zzz' : undefined} stroke="#D9A773" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M68 24h6l-6 6h6" />
        </g>
      )}

      {mood === 'celebrate' && <PartyHat x={40} y={12} tilt={6} />}
      {mood === 'download' && <DownloadBadge />}
      {mood === 'offline' && <OfflineBadge />}
    </svg>
  );
};

const BoltSvg: React.FC<{ mood: BuddyMood; animate: boolean }> = ({ mood, animate }) => {
  const isHappy = mood === 'happy' || mood === 'celebrate';
  const screenColor = mood === 'offline' ? '#F3CE85' : '#67C6FF';
  return (
    <svg viewBox="0 0 96 96" width="100%" height="100%" fill="none" aria-hidden="true">
      <ellipse cx="48" cy="83" rx="22" ry="5" fill="rgba(5, 12, 24, 0.28)" />

      {/* Springy antenna */}
      <path d="M48 25V14" stroke="#7A97B8" strokeWidth="3" strokeLinecap="round" />
      <circle
        cx="48"
        cy="12"
        r="4.6"
        fill={isHappy ? '#F3CE85' : mood === 'offline' ? '#EF7D8A' : '#67A9FF'}
        stroke="#15263B"
        strokeWidth="2"
      />

      {/* Side ear dials */}
      <rect x="16" y="39" width="7" height="15" rx="3.5" fill="#7C9AB8" stroke="#15263B" strokeWidth="2" />
      <rect x="73" y="39" width="7" height="15" rx="3.5" fill="#7C9AB8" stroke="#15263B" strokeWidth="2" />

      {/* Cute stubby arms */}
      <path
        d={isHappy ? 'M29 64c-7-3-11-9-11-12' : 'M30 64c-6 3-9 8-7 11'}
        stroke="#B8CDE0"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d={isHappy ? 'M67 64c7-3 11-9 11-12' : 'M66 64c6 3 9 8 7 11'}
        stroke="#B8CDE0"
        strokeWidth="7"
        strokeLinecap="round"
      />

      {/* Little rounded body */}
      <rect x="31" y="59" width="34" height="18" rx="8" fill="#C9DAEA" stroke="#15263B" strokeWidth="2.2" />
      {/* Chest meter */}
      <rect x="40" y="65" width="16" height="6" rx="3" fill="#182C45" />
      <circle cx="44.5" cy="68" r="1.7" fill="#28C2B8" />
      <circle cx="51.5" cy="68" r="1.7" fill={mood === 'download' ? '#F3CE85' : '#67A9FF'} />

      {/* Rounded feet */}
      <rect x="34" y="75" width="10" height="6" rx="3" fill="#5D7B9E" stroke="#15263B" strokeWidth="1.9" />
      <rect x="52" y="75" width="10" height="6" rx="3" fill="#5D7B9E" stroke="#15263B" strokeWidth="1.9" />

      {/* Head chassis */}
      <rect x="21" y="24" width="54" height="39" rx="16" fill="#DCE8F4" stroke="#15263B" strokeWidth="2.4" />
      {/* Subtle glossy rim */}
      <path d="M33 28.5h22" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.7" />

      {/* Dark glass visor */}
      <rect x="27" y="31" width="42" height="25" rx="10" fill="#102136" stroke="#2D4A6B" strokeWidth="1.6" />

      {/* Visor expression */}
      <g className={animate && mood === 'idle' ? 'anim-blink' : undefined}>
        {isHappy ? (
          <>
            <path d="M34 44c2-4 5.5-4 7.5 0" stroke={screenColor} strokeWidth="2.9" strokeLinecap="round" />
            <path d="M54.5 44c2-4 5.5-4 7.5 0" stroke={screenColor} strokeWidth="2.9" strokeLinecap="round" />
          </>
        ) : mood === 'offline' ? (
          <>
            <path d="M34 43h7.5M54.5 43h7.5" stroke={screenColor} strokeWidth="2.8" strokeLinecap="round" />
          </>
        ) : mood === 'flop' ? (
          <>
            <path d="M34.5 40.5l6 5M40.5 40.5l-6 5" stroke="#F3CE85" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M55.5 40.5l6 5M61.5 40.5l-6 5" stroke="#F3CE85" strokeWidth="2.4" strokeLinecap="round" />
          </>
        ) : (
          <>
            <rect x="35" y="39" width="5.5" height="8" rx="2.75" fill={screenColor} />
            <rect x="55.5" y="39" width="5.5" height="8" rx="2.75" fill={screenColor} />
          </>
        )}
      </g>

      {/* Cute tiny visor blush & mouth */}
      <rect x="31" y="47.5" width="4.5" height="2" rx="1" fill="#F3A2BE" opacity="0.65" />
      <rect x="60.5" y="47.5" width="4.5" height="2" rx="1" fill="#F3A2BE" opacity="0.65" />
      {mood !== 'offline' && (
        <path
          d={isHappy ? 'M43.5 48.5c2.2 2.6 6.8 2.6 9 0' : 'M45 49c1.8 1.5 4.2 1.5 6 0'}
          stroke={screenColor}
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}

      {mood === 'celebrate' && <PartyHat x={54} y={9} tilt={16} />}
      {mood === 'download' && <DownloadBadge />}
      {mood === 'offline' && <OfflineBadge />}
    </svg>
  );
};

const MikaSvg: React.FC<{ mood: BuddyMood; animate: boolean }> = ({ mood, animate }) => {
  const isHappy = mood === 'happy' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 96 96" width="100%" height="100%" fill="none" aria-hidden="true">
      <ellipse cx="48" cy="83" rx="21" ry="5" fill="rgba(28, 12, 22, 0.25)" />

      {/* Twin chibi hair buns */}
      <circle cx="24" cy="28" r="9.5" fill="#6E4A5C" stroke="#341E29" strokeWidth="2.2" />
      <circle cx="72" cy="28" r="9.5" fill="#6E4A5C" stroke="#341E29" strokeWidth="2.2" />
      {/* Pastel pink ribbon clips */}
      <path d="M27 32l5-5" stroke="#F3A2BE" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M69 32l-5-5" stroke="#F3A2BE" strokeWidth="4.2" strokeLinecap="round" />

      {/* Back fluffy bob hair */}
      <path
        d="M21 51c0-18 11-29 27-29s27 11 27 29c0 8-4 13-9 14H30c-5-1-9-6-9-14z"
        fill="#6E4A5C"
        stroke="#341E29"
        strokeWidth="2.3"
      />

      {/* Cozy oversized sweater */}
      <path
        d="M31 62c0-3 34-3 34 0l4 14c0 3-3 5-7 5H34c-4 0-7-2-7-5l4-14z"
        fill="#F3A2BE"
        stroke="#341E29"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Sweater collar */}
      <path d="M40 62c4 4 12 4 16 0" stroke="#FFF4F8" strokeWidth="3.8" strokeLinecap="round" />
      {/* Tiny waving hand */}
      <circle
        cx={isHappy ? 71 : 67}
        cy={isHappy ? 58 : 71}
        r="4.2"
        fill="#FFE3D6"
        stroke="#341E29"
        strokeWidth="1.9"
      />
      <circle cx="29" cy="71" r="4.2" fill="#FFE3D6" stroke="#341E29" strokeWidth="1.9" />

      {/* Round chibi face */}
      <ellipse cx="48" cy="48" rx="19.5" ry="16.5" fill="#FFE6DA" stroke="#341E29" strokeWidth="2.1" />

      {/* Rosy cheeks */}
      <ellipse cx="35" cy="52.5" rx="3.8" ry="2.2" fill="#F28FA8" opacity="0.62" />
      <ellipse cx="61" cy="52.5" rx="3.8" ry="2.2" fill="#F28FA8" opacity="0.62" />

      {/* Eyes */}
      <g className={animate && mood === 'idle' ? 'anim-blink' : undefined}>
        {isHappy ? (
          <>
            <path d="M36 48.5c2-3.6 5.6-3.6 7.6 0" stroke="#341E29" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M52.4 48.5c2-3.6 5.6-3.6 7.6 0" stroke="#341E29" strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : mood === 'flop' ? (
          <>
            <path d="M36.5 46l6 4M42.5 46l-6 4" stroke="#341E29" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M53.5 46l6 4M59.5 46l-6 4" stroke="#341E29" strokeWidth="2.1" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="39.5" cy="48" r="3.6" fill="#3B2130" />
            <circle cx="38.4" cy="46.8" r="1.35" fill="#FFFFFF" />
            <circle cx="56.5" cy="48" r="3.6" fill="#3B2130" />
            <circle cx="55.4" cy="46.8" r="1.35" fill="#FFFFFF" />
          </>
        )}
      </g>

      {/* Cute mouth */}
      {isHappy ? (
        <path d="M44.5 53.2c1.8 3.2 5.2 3.2 7 0" stroke="#341E29" strokeWidth="2" strokeLinecap="round" fill="#F28FA8" />
      ) : mood === 'offline' || mood === 'flop' ? (
        <circle cx="48" cy="54.2" r="2" stroke="#341E29" strokeWidth="1.8" />
      ) : (
        <path d="M45 53.4c1.6 1.8 4.4 1.8 6 0" stroke="#341E29" strokeWidth="1.9" strokeLinecap="round" />
      )}

      {/* Fluffy bangs */}
      <path
        d="M27 42c3-13 12-19 21-19 9 0 18 6 21 19-4-2-8-6-11-10-3 5-7 7-10 7-3 0-7-2-10-7-3 4-7 8-11 10z"
        fill="#7B5467"
        stroke="#341E29"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Hair shine */}
      <path d="M36 30.5c4-2 9-2.8 14-2.2" stroke="#B78FA2" strokeWidth="2.4" strokeLinecap="round" />
      {/* Little star/flower hairpin */}
      <circle cx="60" cy="36" r="2.8" fill="#F8D29C" stroke="#341E29" strokeWidth="1.2" />

      {mood === 'celebrate' && <PartyHat x={40} y={7} tilt={4} />}
      {mood === 'download' && <DownloadBadge />}
      {mood === 'offline' && <OfflineBadge />}
    </svg>
  );
};

export const BuddyAvatar: React.FC<BuddyAvatarProps> = ({
  buddy,
  mood = 'idle',
  size = 80,
  className = '',
  animate = true,
  reactionKey = 0,
}) => {
  const animClass = !animate
    ? ''
    : mood === 'celebrate'
    ? 'anim-celebrate'
    : mood === 'happy'
    ? 'anim-happy'
    : mood === 'download'
    ? 'anim-download'
    : mood === 'flop'
    ? 'anim-flop'
    : mood === 'dive'
    ? 'anim-dive'
    : buddy === 'nimbus'
    ? 'anim-sleep'
    : 'anim-float';

  return (
    <div
      key={mood === 'idle' || mood === 'flop' ? `${buddy}-${mood}` : `${buddy}-${mood}-${reactionKey}`}
      className={`inline-flex items-center justify-center select-none ${animClass} ${className}`}
      style={{ width: size, height: size }}
    >
      {buddy === 'pod' && <PodSvg mood={mood} animate={animate} />}
      {buddy === 'nimbus' && <NimbusSvg mood={mood} animate={animate} />}
      {buddy === 'bolt' && <BoltSvg mood={mood} animate={animate} />}
      {buddy === 'mika' && <MikaSvg mood={mood} animate={animate} />}
    </div>
  );
};
