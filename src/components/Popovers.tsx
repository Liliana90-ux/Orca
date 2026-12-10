import React from 'react';
import { BUDDY_LIST } from '../data/defaults';
import { BuddyId, DownloadItem, ShieldLevel } from '../types/orca';
import { BuddyAvatar } from './BuddyAvatar';
import { CheckIcon, CloseIcon, DownloadIcon, PlusIcon, ShieldIcon } from './Icons';

export const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}> = ({ checked, onChange, label, disabled = false }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus-visible:ring-2 focus-visible:outline-none disabled:opacity-40"
    style={{
      background: checked ? 'var(--accent)' : 'var(--border-strong)',
      ['--tw-ring-color' as string]: 'var(--accent)',
    }}
  >
    <span
      className="inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200"
      style={{
        transform: checked ? 'translateX(19px)' : 'translateX(3px)',
      }}
    />
  </button>
);

interface ShieldPopoverProps {
  domain: string;
  isInternalPage: boolean;
  enabled: boolean;
  onToggleSite: (next: boolean) => void;
  level: ShieldLevel;
  onChangeLevel: (lvl: ShieldLevel) => void;
  totalBlocked: number;
  pageBlocked: number;
  onSimulateBlock: () => void;
  onClose: () => void;
  openUpward?: boolean;
}

export const ShieldPopover: React.FC<ShieldPopoverProps> = ({
  domain,
  isInternalPage,
  enabled,
  onToggleSite,
  level,
  onChangeLevel,
  totalBlocked,
  pageBlocked,
  onSimulateBlock,
  onClose,
  openUpward = false,
}) => {
  const levelLabel = level.charAt(0).toUpperCase() + level.slice(1);
  const adScripts = Math.round(totalBlocked * 0.54);
  const trackers = Math.round(totalBlocked * 0.34);
  const annoyances = Math.max(0, totalBlocked - adScripts - trackers);
  const nextMilestone = Math.ceil((totalBlocked + 1) / 100) * 100;
  const untilMilestone = nextMilestone - totalBlocked;

  return (
    <div
      data-popover-root
      className={`anim-pop absolute z-50 w-[290px] max-w-[calc(100vw-24px)] rounded-2xl p-3.5 ${
        openUpward ? 'right-0 bottom-11' : 'top-10 right-0'
      }`}
      style={{
        background: 'var(--bg-elevated)',
        boxShadow: 'var(--shadow-popover)',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-xl"
            style={{
              background: enabled ? 'var(--accent-soft)' : 'var(--bg-hover)',
              color: enabled ? 'var(--accent)' : 'var(--text-muted)',
            }}
          >
            <ShieldIcon size={17} active={enabled} />
          </div>
          <div>
            <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
              Orca Shield: {enabled ? levelLabel : 'Paused'}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Filtering engine not connected yet
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Close Shield panel"
        >
          <CloseIcon size={12} />
        </button>
      </div>

      {/* Per-site toggle */}
      <div
        className="mt-3 flex items-center justify-between gap-3 rounded-xl px-3 py-2.5"
        style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="min-w-0">
          <div className="truncate text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            {isInternalPage ? 'New Tab (local)' : domain}
          </div>
          <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
            {enabled
              ? isInternalPage
                ? 'Active for web sites'
                : `${pageBlocked} items blocked on this site`
              : 'Shield turned off for this site'}
          </div>
        </div>
        <ToggleSwitch
          checked={enabled}
          onChange={onToggleSite}
          label={`Toggle Orca Shield for ${domain}`}
        />
      </div>

      {/* Blocked counts */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center tabular-nums">
        <div
          className="rounded-xl px-2 py-2"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="text-sm font-bold" style={{ color: 'var(--accent)' }}>
            {totalBlocked}
          </div>
          <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
            Demo counter
          </div>
        </div>
        <div
          className="rounded-xl px-2 py-2"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            {adScripts}
          </div>
          <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
            Demo group A
          </div>
        </div>
        <div
          className="rounded-xl px-2 py-2"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            {trackers + annoyances}
          </div>
          <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
            Demo group B
          </div>
        </div>
      </div>

      {/* Rule strength */}
      <div className="mt-2.5">
        <div className="mb-1 flex items-center justify-between text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
          <span>Planned filter level</span>
          <span>Filter lists not connected</span>
        </div>
        <div
          className="grid grid-cols-3 gap-1 rounded-xl p-1"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          {(['light', 'medium', 'strict'] as ShieldLevel[]).map((lvl) => {
            const active = level === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onChangeLevel(lvl)}
                className="cursor-pointer rounded-lg py-1 text-[11px] font-semibold capitalize transition"
                style={{
                  background: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--accent-ink)' : 'var(--text-secondary)',
                }}
              >
                {lvl}
              </button>
            );
          })}
        </div>
      </div>

      {/* Simulate block button */}
      <button
        type="button"
        onClick={onSimulateBlock}
        className="mt-3 flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition hover:brightness-110 active:scale-[0.99]"
        style={{
          background: 'var(--accent-soft)',
          color: 'var(--accent)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <span className="flex items-center gap-1.5">
          <PlusIcon size={13} />
          <span>Simulate ad blocked</span>
        </span>
        <span className="text-[10.5px] opacity-80 tabular-nums">
          {untilMilestone <= 5 ? `${untilMilestone} to ${nextMilestone}` : '+1'}
        </span>
      </button>

      <p className="mt-2 text-center text-[10px]" style={{ color: 'var(--text-muted)' }}>
        Prototype control only. Website requests are not being filtered in this build.
      </p>
    </div>
  );
};

interface BuddyPickerPopoverProps {
  activeBuddy: BuddyId;
  onSelectBuddy: (id: BuddyId) => void;
  syncTheme: boolean;
  onToggleSyncTheme: (next: boolean) => void;
  onClose: () => void;
  openUpward?: boolean;
}

export const BuddyPickerPopover: React.FC<BuddyPickerPopoverProps> = ({
  activeBuddy,
  onSelectBuddy,
  syncTheme,
  onToggleSyncTheme,
  onClose,
  openUpward = false,
}) => (
  <div
    data-popover-root
    className={`anim-pop absolute z-50 w-[296px] max-w-[calc(100vw-24px)] rounded-2xl p-3.5 ${
      openUpward ? 'right-0 bottom-11' : 'top-10 right-0'
    }`}
    style={{
      background: 'var(--bg-elevated)',
      boxShadow: 'var(--shadow-popover)',
    }}
    onClick={(e) => e.stopPropagation()}
  >
    <div className="mb-2.5 flex items-center justify-between">
      <div>
        <div className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          Choose your buddy
        </div>
        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Collectible companions that react as you browse
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
        style={{ color: 'var(--text-muted)' }}
        aria-label="Close buddy picker"
      >
        <CloseIcon size={12} />
      </button>
    </div>

    <div className="grid grid-cols-2 gap-2">
      {BUDDY_LIST.map((b) => {
        const selected = b.id === activeBuddy;
        return (
          <button
            key={b.id}
            type="button"
            onClick={() => onSelectBuddy(b.id)}
            className="orca-surface-transition relative flex cursor-pointer flex-col items-center rounded-xl p-2.5 text-center hover:bg-[var(--bg-hover)]"
            style={{
              background: selected ? 'var(--accent-soft)' : 'var(--bg-surface)',
              border: `1px solid ${selected ? 'var(--accent)' : 'var(--border-subtle)'}`,
            }}
          >
            {selected && (
              <span
                className="absolute top-2 right-2 flex h-4 w-4 items-center justify-center rounded-full"
                style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
              >
                <CheckIcon size={10} />
              </span>
            )}
            <BuddyAvatar buddy={b.id} mood={selected ? 'happy' : 'idle'} size={56} animate={selected} />
            <div className="font-display mt-0.5 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              {b.name}
            </div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              {b.role}
            </div>
            <div className="mt-1.5 flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: b.swatch }}
              />
              <span>{b.paletteLabel}</span>
            </div>
          </button>
        );
      })}
    </div>

    <div
      className="mt-3 flex items-center justify-between gap-2 rounded-xl px-3 py-2"
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
    >
      <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
        Match theme to buddy
      </span>
      <ToggleSwitch checked={syncTheme} onChange={onToggleSyncTheme} label="Match theme to buddy" />
    </div>
  </div>
);

interface DownloadsPopoverProps {
  downloads: DownloadItem[];
  onSimulateDownload: () => void;
  onClearDownloads: () => void;
  onClose: () => void;
  openUpward?: boolean;
}

export const DownloadsPopover: React.FC<DownloadsPopoverProps> = ({
  downloads,
  onSimulateDownload,
  onClearDownloads,
  onClose,
  openUpward = false,
}) => (
  <div
    data-popover-root
    className={`anim-pop absolute z-50 w-[280px] max-w-[calc(100vw-24px)] rounded-2xl p-3.5 ${
      openUpward ? 'right-0 bottom-11' : 'top-10 right-0'
    }`}
    style={{
      background: 'var(--bg-elevated)',
      boxShadow: 'var(--shadow-popover)',
    }}
    onClick={(e) => e.stopPropagation()}
  >
    <div className="mb-2.5 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <DownloadIcon size={15} />
        <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
          Downloads
        </span>
      </div>
      <div className="flex items-center gap-1">
        {downloads.length > 0 && (
          <button
            type="button"
            onClick={onClearDownloads}
            className="cursor-pointer rounded-lg px-2 py-0.5 text-[10.5px] hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-muted)' }}
          >
            Clear
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Close downloads"
        >
          <CloseIcon size={12} />
        </button>
      </div>
    </div>

    {downloads.length === 0 ? (
      <div
        className="rounded-xl px-3 py-5 text-center text-xs"
        style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)' }}
      >
        No recent downloads yet.
      </div>
    ) : (
      <div className="orca-scroll max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
        {downloads.map((d) => (
          <div
            key={d.id}
            className="rounded-xl px-2.5 py-2"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[11.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
                {d.filename}
              </span>
              <span className="shrink-0 text-[10px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {d.status === 'done' ? d.size : d.status === 'failed' ? 'Failed' : `${d.progress}%`}
              </span>
            </div>
            {d.status === 'downloading' ? (
              <div
                className="mt-1.5 h-1 w-full overflow-hidden rounded-full"
                style={{ background: 'var(--border-subtle)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{ width: `${d.progress}%`, background: 'var(--accent)' }}
                />
              </div>
            ) : (
              <div className="mt-0.5 text-[10px]" style={{ color: d.status === 'failed' ? 'var(--warm)' : 'var(--accent)' }}>
                {d.status === 'failed' ? 'Download failed' : `Saved · ${d.timeLabel}`}
              </div>
            )}
          </div>
        ))}
      </div>
    )}

    <button
      type="button"
      onClick={onSimulateDownload}
      className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition hover:brightness-110 active:scale-[0.99]"
      style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
    >
      <DownloadIcon size={13} />
      <span>Add sample download</span>
    </button>
  </div>
);
