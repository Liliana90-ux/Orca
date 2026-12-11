import React from 'react';
import { FaviconKey, SearchEngineId } from '../types/orca';

interface IconProps {
  className?: string;
  size?: number;
}

export const OrcaLogo: React.FC<{ size?: number; className?: string }> = ({
  size = 20,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    {/* Tail fluke */}
    <path
      d="M21.8 14.2c1.9-1.7 3.8-2.2 4.9-1.8-.8 1.5-1.4 2.7-1.6 3.7 1 .8 1.6 1.7 1.9 2.7-1.7.1-3.4-.6-5-2.1"
      fill="var(--accent)"
      opacity="0.92"
    />
    {/* Dorsal fin */}
    <path
      d="M12.5 8.8c.5-3.4 2.1-5.2 3.8-5.5.1 2.2.7 4 1.8 5.5"
      fill="currentColor"
    />
    {/* Body */}
    <path
      d="M3.2 15.8c0-4.8 4.4-8.1 10.1-8.1 5.4 0 9.6 3.2 10.3 7.2.2 1.3-.3 2.7-1.8 3.8-2 1.5-5.2 2.4-8.8 2.4-5.9 0-9.8-2.1-9.8-5.3z"
      fill="currentColor"
    />
    {/* Soft belly */}
    <path
      d="M6.4 18.2c2.1 1.6 5.2 2.2 8.9 1.9 2.9-.3 5.2-1.1 6.4-2.2-2.2-.2-4.8-.6-7.7-.6-2.9 0-5.4.3-7.6.9z"
      fill="var(--bg-chrome)"
      opacity="0.88"
    />
    {/* Signature oval eye patch */}
    <ellipse
      cx="9.6"
      cy="12.9"
      rx="2.3"
      ry="1.25"
      transform="rotate(-17 9.6 12.9)"
      fill="var(--accent)"
    />
    {/* Eye dot */}
    <circle cx="8.1" cy="15.1" r="0.95" fill="var(--bg-chrome)" />
  </svg>
);

export const SearchEngineIcon: React.FC<{ engine: SearchEngineId; size?: number }> = ({
  engine,
  size = 16,
}) => {
  if (engine === 'google') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M21.8 12.23c0-.72-.06-1.41-.19-2.07H12v3.92h5.5a4.7 4.7 0 0 1-2.04 3.09v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.5z"
          fill="#4285F4"
        />
        <path
          d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.66 0-4.91-1.79-5.71-4.21H2.88v2.64A10.17 10.17 0 0 0 12 22z"
          fill="#34A853"
        />
        <path
          d="M6.29 13.74A6.1 6.1 0 0 1 5.97 12c0-.61.11-1.19.32-1.74V7.62H2.88A10.02 10.02 0 0 0 1.82 12c0 1.61.39 3.14 1.06 4.38l3.41-2.64z"
          fill="#FBBC05"
        />
        <path
          d="M12 6.05c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 3.01 14.75 2 12 2A10.17 10.17 0 0 0 2.88 7.62l3.41 2.64C7.09 7.84 9.34 6.05 12 6.05z"
          fill="#EA4335"
        />
      </svg>
    );
  }
  if (engine === 'bing') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M5.5 3.2v13.9l4.2 2.4 7.7-4.4c1-.57 1.6-1.63 1.6-2.78 0-1.36-.85-2.58-2.13-3.03l-5.35-1.88 1.52 3.8 2.28.88-5.62 3.22V4.7L5.5 3.2z"
          fill="#2EA3F2"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#DE5833" />
      <path
        d="M8.8 18.2c-.3-2.5-.4-5.6.3-7.6.7-2 2.4-3.1 4.1-2.8 1.6.3 2.5 1.5 2.5 2.9 0 1.4-.9 2.3-1.1 3.7-.2 1.2.1 2.6.2 3.8H8.8z"
        fill="#FFFFFF"
      />
      <path d="M14.3 10.8c1.5-.2 2.9.2 3.1.8.2.5-.9 1.1-2.6 1.1l-.5-1.9z" fill="#F4C430" />
      <circle cx="12.7" cy="10.2" r="0.9" fill="#2A2A2A" />
      <path d="M9.8 14.9l1.8.7-1.8.8v-1.5z" fill="#3EA656" />
    </svg>
  );
};

export const FaviconIcon: React.FC<{ name: FaviconKey; size?: number; className?: string }> = ({
  name,
  size = 15,
  className = '',
}) => {
  switch (name) {
    case 'orca':
      return <OrcaLogo size={size} className={className} />;
    case 'wiki':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="17" height="17" rx="4.5" fill="rgba(165,191,212,0.18)" />
          <path
            d="M4.2 6.3h1.8l1.6 5.9 1.6-4.7-.5-1.2h1.6l1.8 5.9 1.7-5.9h1.6l-2.7 7.6h-1.3L10 9.8l-1.5 4.1H7.1L4.2 6.3z"
            fill="currentColor"
          />
        </svg>
      );
    case 'mdn':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="17" height="17" rx="4.5" fill="rgba(103,169,255,0.2)" />
          <path d="M5 13.5V6.5l3 3.8 3-3.8v7" stroke="#67A9FF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13.6 13.5h2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'map':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M10 2.6c-2.9 0-5.2 2.2-5.2 5 0 3.7 5.2 9.4 5.2 9.4s5.2-5.7 5.2-9.4c0-2.8-2.3-5-5.2-5z"
            stroke="#28C2B8"
            strokeWidth="1.75"
            fill="rgba(40,194,184,0.16)"
          />
          <circle cx="10" cy="7.6" r="1.7" fill="#28C2B8" />
        </svg>
      );
    case 'archive':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M3.5 6.8L10 3.4l6.5 3.4H3.5z" fill="#F2C57C" />
          <path d="M5.5 8.8v5M8.5 8.8v5M11.5 8.8v5M14.5 8.8v5M3.8 15.8h12.4" stroke="#F2C57C" strokeWidth="1.65" strokeLinecap="round" />
        </svg>
      );
    case 'github':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M10 2a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.35c-2.22.48-2.69-1.07-2.69-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.71 1.22 1.87.87 2.33.66.07-.52.28-.87.5-1.07-1.77-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.22 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 10 2z"
            fill="currentColor"
          />
        </svg>
      );
    case 'ddg':
      return <SearchEngineIcon engine="duckduckgo" size={size} />;
    case 'mastodon':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="2.2" y="2.2" width="15.6" height="15.6" rx="4.5" fill="rgba(157,150,242,0.22)" />
          <path d="M6.2 13V8.2c0-1 .8-1.8 1.8-1.8.9 0 1.6.6 2 1.4.4-.8 1.1-1.4 2-1.4 1 0 1.8.8 1.8 1.8V13" stroke="#A8A1FF" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 8v3.6" stroke="#A8A1FF" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case 'aspect':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="2.5" y="4.5" width="15" height="11" rx="2.5" stroke="var(--accent)" strokeWidth="1.7" />
          <rect x="6.5" y="2.5" width="7" height="15" rx="1.8" stroke="var(--warm)" strokeWidth="1.4" strokeDasharray="2 2" />
        </svg>
      );
    case 'offline':
      return <WifiOffIcon size={size} className={className} />;
    case 'search':
      return <SearchIcon size={size} className={className} />;
    case 'music':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M7.5 14.5V5.5l8-1.8v9" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="5.7" cy="14.5" r="1.8" fill="currentColor" />
          <circle cx="13.7" cy="12.7" r="1.8" fill="currentColor" />
        </svg>
      );
    case 'book':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M3.5 4.8A1.8 1.8 0 0 1 5.3 3H10v13.5H5.3a1.8 1.8 0 0 1-1.8-1.8V4.8z" stroke="currentColor" strokeWidth="1.6" />
          <path d="M16.5 4.8A1.8 1.8 0 0 0 14.7 3H10v13.5h4.7a1.8 1.8 0 0 0 1.8-1.8V4.8z" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    case 'game':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="2.5" y="5" width="15" height="10" rx="3" stroke="#F2C57C" strokeWidth="1.6" />
          <path d="M6.5 8.5v3M5 10h3" stroke="#F2C57C" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="13.2" cy="9" r="1.1" fill="#28C2B8" />
          <circle cx="15.4" cy="11.2" r="1.1" fill="#28C2B8" />
        </svg>
      );
    case 'settings':
      return <SettingsIcon size={size} className={className} />;
    case 'bookmark':
      return <StarIcon size={size} className={className} />;
    case 'history':
      return <ClockIcon size={size} className={className} />;
    case 'download':
      return <DownloadIcon size={size} className={className} />;
    case 'extension':
      return <PuzzleIcon size={size} className={className} />;
    default:
      return <GlobeIcon size={size} className={className} />;
  }
};

export const PlusIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M10 4.2v11.6M4.2 10h11.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 14, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
  </svg>
);

export const MinusIcon: React.FC<IconProps> = ({ size = 13, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path d="M3.5 8h9" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
  </svg>
);

export const MaximizeIcon: React.FC<IconProps> = ({ size = 12, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <rect x="3.2" y="3.2" width="9.6" height="9.6" rx="1.8" stroke="currentColor" strokeWidth="1.55" />
  </svg>
);

export const RestoreIcon: React.FC<IconProps> = ({ size = 12, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <rect x="2.6" y="4.8" width="8.6" height="8.6" rx="1.6" stroke="currentColor" strokeWidth="1.45" />
    <path d="M5.4 4.8V3.8a1.2 1.2 0 0 1 1.2-1.2h5.6a1.2 1.2 0 0 1 1.2 1.2v5.6a1.2 1.2 0 0 1-1.2 1.2h-1" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
  </svg>
);

export const ArrowLeftIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M12.2 5.2L7.4 10l4.8 4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ArrowRightIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M7.8 5.2L12.6 10l-4.8 4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ size = 13, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path d="M4.2 6.2L8 10l3.8-3.8" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ReloadIcon: React.FC<IconProps> = ({ size = 15, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M15.8 7.5A6.4 6.4 0 1 0 16.4 11" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <path d="M12.8 7.6h3.4V4.2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SearchIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.75" />
    <path d="M13.2 13.2L16.8 16.8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

export const ShieldIcon: React.FC<{ size?: number; active?: boolean; className?: string }> = ({
  size = 16,
  active = true,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M10 2.5L4 4.9v4.6c0 4 2.55 6.9 6 8 3.45-1.1 6-4 6-8V4.9L10 2.5z"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      fill={active ? 'var(--accent-soft)' : 'none'}
    />
    {active ? (
      <path d="M7.4 10.1l1.8 1.8 3.5-3.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M7.6 7.8l4.8 4.8" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
    )}
  </svg>
);

export const DownloadIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M10 3.6v9.2M6.4 9.5L10 13.1l3.6-3.6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4.2 15.8h11.6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

export const UploadIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M10 13.2V4M6.4 7.3L10 3.7l3.6 3.6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4.2 15.8h11.6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

export const SettingsIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle cx="10" cy="10" r="2.7" stroke="currentColor" strokeWidth="1.7" />
    <path
      d="M10 2.6v1.9M10 15.5v1.9M2.6 10h1.9M15.5 10h1.9M4.75 4.75l1.35 1.35M13.9 13.9l1.35 1.35M15.25 4.75L13.9 6.1M6.1 13.9l-1.35 1.35"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);

export const SunIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle cx="10" cy="10" r="3.4" stroke="currentColor" strokeWidth="1.7" />
    <path
      d="M10 2.5v1.8M10 15.7v1.8M2.5 10h1.8M15.7 10h1.8M4.7 4.7l1.3 1.3M14 14l1.3 1.3M15.3 4.7L14 6M6 14l-1.3 1.3"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
  </svg>
);

export const MoonIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M15.7 12.1A6.2 6.2 0 0 1 7.9 4.3a6.5 6.5 0 1 0 7.8 7.8z"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ZzzIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 14" fill="none" className={className} aria-hidden="true">
    <path d="M1.5 5.5h4.2L1.8 10.5h4.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M8.4 3.5h3.8L8.6 8h3.8" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14.6 1.8h3.2l-3 3.7h3.2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const WifiOffIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M3 3l14 14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M6.8 11.4a4.8 4.8 0 0 1 4.4-1.1M3.8 8.3a9.2 9.2 0 0 1 3.1-1.9M11.3 6.2c1.8.2 3.5.9 4.9 2.1M13.2 11.4a4.6 4.6 0 0 0-.6-.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
    <circle cx="10" cy="14.9" r="1.2" fill="currentColor" />
  </svg>
);

export const WifiIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M3.5 8.2a9.6 9.6 0 0 1 13 0M6.4 11.3a5.5 5.5 0 0 1 7.2 0" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <circle cx="10" cy="14.7" r="1.25" fill="currentColor" />
  </svg>
);

export const GlobeIcon: React.FC<IconProps> = ({ size = 15, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle cx="10" cy="10" r="7.2" stroke="currentColor" strokeWidth="1.6" />
    <ellipse cx="10" cy="10" rx="3.2" ry="7.2" stroke="currentColor" strokeWidth="1.4" />
    <path d="M3.2 10h13.6" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

export const LayoutVerticalIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <rect x="2.6" y="3.2" width="14.8" height="13.6" rx="2.6" stroke="currentColor" strokeWidth="1.6" />
    <path d="M7.5 3.4v13.2" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

export const LayoutHorizontalIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <rect x="2.6" y="3.2" width="14.8" height="13.6" rx="2.6" stroke="currentColor" strokeWidth="1.6" />
    <path d="M2.8 7.6h14.4" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

export const LayoutAutoIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <rect x="2.6" y="3.2" width="14.8" height="13.6" rx="2.6" stroke="currentColor" strokeWidth="1.6" />
    <path d="M7.3 3.4v13.2M7.3 8.2h9.9" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.2 1.8" />
  </svg>
);

export const PencilIcon: React.FC<IconProps> = ({ size = 13, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path d="M11.3 2.5l2.2 2.2-7.8 7.8-3 .8.8-3 7.8-7.8z" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" />
  </svg>
);

export const AlertCircleIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle cx="10" cy="10" r="7.2" stroke="currentColor" strokeWidth="1.7" />
    <path d="M10 6.4v4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="10" cy="13.5" r="1" fill="currentColor" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ size = 14, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path d="M3.4 8.3l3.1 3.1 6.2-6.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const PuzzleIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M8.2 3.2a1.8 1.8 0 1 1 3.6 0v1.2h2.6a1.4 1.4 0 0 1 1.4 1.4v2.6h.8a1.6 1.6 0 1 1 0 3.2h-.8v2.6a1.4 1.4 0 0 1-1.4 1.4H5.6a1.4 1.4 0 0 1-1.4-1.4V5.8a1.4 1.4 0 0 1 1.4-1.4h2.6V3.2z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const LockIcon: React.FC<IconProps> = ({ size = 13, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <rect x="3.2" y="7" width="9.6" height="6.8" rx="1.8" stroke="currentColor" strokeWidth="1.5" />
    <path d="M5.4 7V5a2.6 2.6 0 0 1 5.2 0v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const UndoIcon: React.FC<IconProps> = ({ size = 14, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path d="M5.6 4.2L2.6 7.2l3 3" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M2.8 7.2h6.8a3.6 3.6 0 0 1 0 7.2H8.4" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
  </svg>
);

export const SoundOnIcon: React.FC<IconProps> = ({ size = 15, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M4.2 8h3.1l4.2-3.4v10.8L7.3 12H4.2a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M14.2 7.4a3.8 3.8 0 0 1 0 5.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const SoundOffIcon: React.FC<IconProps> = ({ size = 15, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M4.2 8h3.1l4.2-3.4v10.8L7.3 12H4.2a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M14 8.2l3.4 3.6M17.4 8.2L14 11.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const HomeIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M3.4 9.2L10 3.4l6.6 5.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5.4 8.2v7.4h9.2V8.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const StarIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M10 2.8l2.2 4.5 4.9.7-3.6 3.5.9 4.9L10 14.1l-4.4 2.3.9-4.9L2.9 8l4.9-.7L10 2.8z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const StarFilledIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M10 2.8l2.2 4.5 4.9.7-3.6 3.5.9 4.9L10 14.1l-4.4 2.3.9-4.9L2.9 8l4.9-.7L10 2.8z"
      fill="currentColor"
    />
  </svg>
);

export const MenuDotsIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle cx="10" cy="4.2" r="1.6" fill="currentColor" />
    <circle cx="10" cy="10" r="1.6" fill="currentColor" />
    <circle cx="10" cy="15.8" r="1.6" fill="currentColor" />
  </svg>
);

export const ClockIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle cx="10" cy="10" r="7.2" stroke="currentColor" strokeWidth="1.7" />
    <path d="M10 6v4.2l3 1.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const StopIcon: React.FC<IconProps> = ({ size = 14, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="5" width="10" height="10" rx="2" fill="currentColor" />
  </svg>
);

export const TrashIcon: React.FC<IconProps> = ({ size = 15, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M4.5 6.5h11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M7.5 6.5V4.8h5v1.7M6.5 6.5l.6 9.7h5.8l.6-9.7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const FolderIcon: React.FC<IconProps> = ({ size = 15, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M3 6.2A1.7 1.7 0 0 1 4.7 4.5h3.4l1.8 2h5.4A1.7 1.7 0 0 1 17 8.2v6.1a1.7 1.7 0 0 1-1.7 1.7H4.7A1.7 1.7 0 0 1 3 14.3V6.2z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

export const ExternalLinkIcon: React.FC<IconProps> = ({ size = 14, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M8.5 4.5H5.8A1.3 1.3 0 0 0 4.5 5.8v8.4a1.3 1.3 0 0 0 1.3 1.3h8.4a1.3 1.3 0 0 0 1.3-1.3v-2.7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M11.8 4.5h3.7v3.7M15.3 4.7L9.6 10.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const PlayIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M6.5 4.8l8.2 5.2-8.2 5.2V4.8z" fill="currentColor" />
  </svg>
);

export const LockIconSmall: React.FC<IconProps> = ({ size = 12, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="9" width="10" height="7" rx="2" stroke="currentColor" strokeWidth="1.8" />
    <path d="M7.5 9V7a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

export const InfoIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle cx="10" cy="10" r="7.4" stroke="currentColor" strokeWidth="1.7" />
    <path d="M10 9v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="10" cy="6.4" r="1" fill="currentColor" />
  </svg>
);

export const HeartIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M10 15.6S3.8 12 3.8 8.1A3.1 3.1 0 0 1 10 6.6a3.1 3.1 0 0 1 6.2 1.5c0 3.9-6.2 7.5-6.2 7.5z"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
  </svg>
);

export const TabIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <rect x="3" y="4.5" width="14" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
    <path d="M3 8.5h14" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

export const RefreshIcon: React.FC<IconProps> = ({ size = 15, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M16.2 10a6.2 6.2 0 1 1-1.8-4.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M16.4 4.2v3.6h-3.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const KeyIcon: React.FC<IconProps> = ({ size = 15, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle cx="7" cy="7" r="3.4" stroke="currentColor" strokeWidth="1.7" />
    <path d="M9.6 9.6L15.5 15.5M13 13l1.8-1.8M11 11l1.8-1.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const PaletteIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M10 3.4a6.6 6.6 0 0 0 0 13.2c1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7h1.2a3.7 3.7 0 0 0 3.7-3.7C17.6 5.4 14.2 3.4 10 3.4z" stroke="currentColor" strokeWidth="1.6" />
    <circle cx="6.6" cy="8.2" r="1" fill="currentColor" />
    <circle cx="9.4" cy="6.2" r="1" fill="currentColor" />
    <circle cx="13" cy="8" r="1" fill="currentColor" />
  </svg>
);
