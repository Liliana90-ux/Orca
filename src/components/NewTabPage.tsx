import React, { useEffect, useRef, useState } from 'react';
import {
  BUDDIES,
  SEARCH_ENGINES,
  SEARCH_ENGINE_LIST,
  extractDomain,
  inferFaviconFromDomain,
} from '../data/defaults';
import {
  BuddyId,
  BuddyMood,
  SearchEngineId,
  ShortcutItem,
  WallpaperId,
} from '../types/orca';
import { BuddyAvatar } from './BuddyAvatar';
import { WaterSplashOverlay } from './BuddyParade';
import {
  ChevronDownIcon,
  CloseIcon,
  FaviconIcon,
  PencilIcon,
  PlusIcon,
  SearchEngineIcon,
  SearchIcon,
} from './Icons';

interface NewTabPageProps {
  buddy: BuddyId;
  buddyMood: BuddyMood;
  buddyMessage: string | null;
  reactionKey: number;
  onPetBuddy: () => void;
  onOpenBuddyPicker: () => void;
  searchEngine: SearchEngineId;
  onChangeSearchEngine: (engine: SearchEngineId) => void;
  onNavigate: (input: string) => void;
  shortcuts: ShortcutItem[];
  onSaveShortcut: (item: ShortcutItem, isNew: boolean) => void;
  onDeleteShortcut: (id: string) => void;
  wallpaper: WallpaperId;
  isCompact: boolean;
  isUltrawide: boolean;
  pageWidth: number;
  onTriggerParade: () => void;
  onTriggerDive: () => void;
  isDiving: boolean;
  isFlopped: boolean;
}

const TILE_COLORS = ['#28C2B8', '#67A9FF', '#F2C57C', '#F3A2BE', '#9D96F2', '#8EA8C3', '#E88A6B'];

function formatClock(d: Date): string {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getGreeting(hour: number): string {
  if (hour < 5) return 'Quiet night';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export const NewTabPage: React.FC<NewTabPageProps> = ({
  buddy,
  buddyMood,
  buddyMessage,
  reactionKey,
  onPetBuddy,
  onOpenBuddyPicker,
  searchEngine,
  onChangeSearchEngine,
  onNavigate,
  shortcuts,
  onSaveShortcut,
  onDeleteShortcut,
  wallpaper,
  isCompact,
  isUltrawide,
  pageWidth,
  onTriggerParade,
  onTriggerDive,
  isDiving,
  isFlopped,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [query, setQuery] = useState('');
  const [engineMenuOpen, setEngineMenuOpen] = useState(false);
  const [editing, setEditing] = useState<{ item: ShortcutItem; isNew: boolean } | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editColor, setEditColor] = useState('#28C2B8');

  const scrollRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<HTMLDivElement>(null);
  const diveArmedRef = useRef(true);
  const lastParadeQueryRef = useRef('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!engineMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (engineRef.current && !engineRef.current.contains(e.target as Node)) {
        setEngineMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [engineMenuOpen]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distFromBottom <= 14 && el.scrollTop > 40 && diveArmedRef.current) {
      diveArmedRef.current = false;
      onTriggerDive();
    } else if (distFromBottom > 70) {
      diveArmedRef.current = true;
    }
  };

  const handleQueryChange = (val: string) => {
    setQuery(val);
    const lower = val.trim().toLowerCase();
    if (lower === 'orca' && lastParadeQueryRef.current !== 'orca') {
      lastParadeQueryRef.current = 'orca';
      onTriggerParade();
    } else if (lower !== 'orca') {
      lastParadeQueryRef.current = lower;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    if (trimmed.toLowerCase() === 'orca') {
      onTriggerParade();
    }
    onNavigate(trimmed);
  };

  const openAddShortcut = () => {
    const fresh: ShortcutItem = {
      id: `sc-${Date.now()}`,
      title: '',
      url: '',
      domain: '',
      favicon: 'globe',
      color: TILE_COLORS[shortcuts.length % TILE_COLORS.length],
    };
    setEditTitle('');
    setEditUrl('');
    setEditColor(fresh.color);
    setEditing({ item: fresh, isNew: true });
  };

  const openEditShortcut = (item: ShortcutItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditTitle(item.title);
    setEditUrl(item.url);
    setEditColor(item.color);
    setEditing({ item, isNew: false });
  };

  const submitShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const rawUrl = editUrl.trim();
    const cleanTitle = editTitle.trim();
    if (!rawUrl || !cleanTitle) return;
    const normalizedUrl =
      rawUrl.startsWith('http://') || rawUrl.startsWith('https://') || rawUrl.startsWith('orca://')
        ? rawUrl
        : `https://${rawUrl}`;
    const domain = extractDomain(normalizedUrl);
    onSaveShortcut(
      {
        ...editing.item,
        title: cleanTitle.slice(0, 18),
        url: normalizedUrl,
        domain,
        favicon: inferFaviconFromDomain(domain),
        color: editColor,
      },
      editing.isNew
    );
    setEditing(null);
  };

  const wallpaperStyle: React.CSSProperties =
    wallpaper === 'minimal'
      ? { background: 'var(--bg-page)' }
      : { background: `var(--wp-${wallpaper})` };

  const currentEngine = SEARCH_ENGINES[searchEngine];
  const buddyMeta = BUDDIES[buddy];
  const showSingleRowShortcuts = pageWidth >= 690;
  const totalSlots = Math.min(8, shortcuts.length + (shortcuts.length < 8 ? 1 : 0));

  return (
    <div className="relative h-full w-full overflow-hidden" style={wallpaperStyle}>
      {/* Scrollable container (quiet deep-ocean tail below enables the Pod dive easter egg) */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="orca-scroll relative h-full w-full overflow-y-auto overflow-x-hidden"
      >
        {/* Primary calm centered viewport */}
        <div
          className="mx-auto flex min-h-full w-full flex-col items-center justify-center px-4 py-8 sm:px-7"
          style={{ maxWidth: isUltrawide ? 780 : 760 }}
        >
          {/* Small local clock + greeting */}
          <div className="mb-6 flex flex-col items-center text-center select-none">
            <span
              className="text-xs font-medium tracking-[0.06em] tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {formatClock(now)}
            </span>
            <h1
              className="font-display mt-1 font-medium tracking-tight"
              style={{
                fontSize: isCompact ? '1.6rem' : '2.05rem',
                lineHeight: 1.15,
                color: 'var(--text-primary)',
              }}
            >
              {getGreeting(now.getHours())}
            </h1>
          </div>

          {/* Centered pill search bar with engine switcher on left */}
          <form
            onSubmit={handleSubmit}
            className="relative w-full"
            style={{ maxWidth: 560 }}
            role="search"
          >
            <div
              className="orca-surface-transition flex h-12 w-full items-center gap-1.5 rounded-full px-2 focus-within:ring-2"
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border-strong)',
                boxShadow: 'var(--shadow-soft)',
                backdropFilter: 'blur(12px)',
                ['--tw-ring-color' as string]: 'var(--accent)',
              }}
            >
              {/* Search engine switcher */}
              <div ref={engineRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setEngineMenuOpen((o) => !o)}
                  className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition hover:bg-[var(--bg-hover)]"
                  style={{ color: 'var(--text-secondary)' }}
                  title={`Search engine: ${currentEngine.name}`}
                  aria-label="Choose search engine"
                  aria-expanded={engineMenuOpen}
                >
                  <SearchEngineIcon engine={searchEngine} size={16} />
                  {!isCompact && <span className="hidden sm:inline">{currentEngine.short}</span>}
                  <ChevronDownIcon size={12} />
                </button>

                {engineMenuOpen && (
                  <div
                    className="anim-pop absolute top-10 left-0 z-40 w-44 rounded-2xl p-1.5"
                    style={{
                      background: 'var(--bg-elevated)',
                      boxShadow: 'var(--shadow-popover)',
                    }}
                  >
                    {SEARCH_ENGINE_LIST.map((eng) => {
                      const selected = eng.id === searchEngine;
                      return (
                        <button
                          key={eng.id}
                          type="button"
                          onClick={() => {
                            onChangeSearchEngine(eng.id);
                            setEngineMenuOpen(false);
                          }}
                          className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium transition hover:bg-[var(--bg-hover)]"
                          style={{
                            background: selected ? 'var(--accent-soft)' : undefined,
                            color: selected ? 'var(--accent)' : 'var(--text-primary)',
                          }}
                        >
                          <span className="flex items-center gap-2">
                            <SearchEngineIcon engine={eng.id} size={15} />
                            <span>{eng.name}</span>
                          </span>
                          {selected && (
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ background: 'var(--accent)' }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div
                className="h-5 w-px shrink-0"
                style={{ background: 'var(--border-subtle)' }}
                aria-hidden="true"
              />

              <input
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder={isCompact ? `Search ${currentEngine.short}...` : currentEngine.placeholder}
                className="min-w-0 flex-1 bg-transparent px-2 text-[14px] outline-none placeholder:text-[var(--text-muted)]"
                style={{ color: 'var(--text-primary)' }}
                aria-label="Search the web or enter an address"
              />

              <button
                type="submit"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-[var(--bg-hover)]"
                style={{ color: query.trim() ? 'var(--accent)' : 'var(--text-muted)' }}
                aria-label="Search"
              >
                <SearchIcon size={16} />
              </button>
            </div>
          </form>

          {/* Active Buddy resting calmly beneath the search bar (hidden on narrow phone layout where buddy sits in the bottom corner) */}
          {!isCompact && (
            <div className="relative mt-4 mb-5 flex flex-col items-center">
              <div className="relative flex items-center gap-3">
                <button
                  type="button"
                  onClick={onPetBuddy}
                  onDoubleClick={onOpenBuddyPicker}
                  className="group relative cursor-pointer rounded-full p-1 transition focus:outline-none"
                  title={`Say hi to ${buddyMeta.name} (double-click to switch buddy)`}
                  aria-label={`Interact with buddy ${buddyMeta.name}`}
                  style={{
                    opacity: isDiving && buddy === 'pod' ? 0 : 1,
                    transition: 'opacity 180ms ease',
                  }}
                >
                  <BuddyAvatar
                    buddy={buddy}
                    mood={isFlopped ? 'flop' : buddyMood}
                    size={86}
                    reactionKey={reactionKey}
                  />
                </button>

                {buddyMessage && pageWidth >= 620 && (
                  <div
                    className="anim-pop font-display absolute left-full ml-1.5 max-w-[200px] rounded-2xl rounded-bl-sm px-3 py-1.5 text-xs leading-snug whitespace-normal"
                    style={{
                      background: 'var(--bg-elevated)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-strong)',
                      boxShadow: 'var(--shadow-soft)',
                      width: 'max-content',
                    }}
                  >
                    {buddyMessage}
                  </div>
                )}
              </div>

              {buddyMessage && pageWidth < 620 && (
                <div
                  className="anim-pop font-display mb-1 max-w-[240px] rounded-2xl px-3 py-1 text-center text-xs leading-snug"
                  style={{
                    background: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-strong)',
                    boxShadow: 'var(--shadow-soft)',
                  }}
                >
                  {buddyMessage}
                </div>
              )}

              <button
                type="button"
                data-popover-root
                onClick={onOpenBuddyPicker}
                className="font-display -mt-1 cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium transition hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--text-muted)' }}
              >
                {buddyMeta.name}
              </button>
            </div>
          )}

          {/* Spacer on compact phone layout */}
          {isCompact && <div className="h-7" />}

          {/* Editable shortcut tiles: 1 single row when wide, 2-row grid when narrow */}
          <div
            className="w-full"
            style={{
              maxWidth: showSingleRowShortcuts ? 720 : 388,
            }}
          >
            <div
              className="grid"
              style={{
                gap: pageWidth < 330 ? '6px' : '10px',
                gridTemplateColumns: showSingleRowShortcuts
                  ? `repeat(${Math.max(4, totalSlots)}, minmax(0, 1fr))`
                  : 'repeat(4, minmax(0, 1fr))',
              }}
            >
              {shortcuts.map((sc) => (
                <div key={sc.id} className="group relative min-w-0">
                  <button
                    type="button"
                    onClick={() => onNavigate(sc.url)}
                    className="orca-surface-transition flex w-full cursor-pointer flex-col items-center gap-2 rounded-[14px] px-1 py-2.5 hover:-translate-y-0.5 hover:bg-[var(--bg-hover)] focus-visible:ring-2 focus-visible:outline-none sm:px-1.5 sm:py-3"
                    style={{
                      ['--tw-ring-color' as string]: 'var(--accent)',
                    }}
                    title={`${sc.title} — ${sc.domain}`}
                  >
                    <div
                      className={`flex items-center justify-center rounded-[13px] transition group-hover:scale-105 ${
                        pageWidth < 330 ? 'h-10 w-10' : 'h-11 w-11'
                      }`}
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-subtle)',
                        boxShadow: 'var(--shadow-soft)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <FaviconIcon name={sc.favicon} size={20} />
                    </div>
                    <span
                      className="w-full truncate text-center text-[11px] font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {sc.title}
                    </span>
                  </button>

                  {/* Subtle hover edit button */}
                  <button
                    type="button"
                    onClick={(e) => openEditShortcut(sc, e)}
                    className="absolute top-1 right-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full opacity-0 transition group-hover:opacity-100 focus:opacity-100"
                    style={{
                      background: 'var(--bg-elevated)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-strong)',
                    }}
                    title={`Edit ${sc.title}`}
                    aria-label={`Edit ${sc.title}`}
                  >
                    <PencilIcon size={10} />
                  </button>
                </div>
              ))}

              {shortcuts.length < 8 && (
                <button
                  type="button"
                  onClick={openAddShortcut}
                  className="orca-surface-transition group flex w-full cursor-pointer flex-col items-center gap-2 rounded-[14px] px-1.5 py-3 hover:-translate-y-0.5 hover:bg-[var(--bg-hover)]"
                  title="Add shortcut (up to 8)"
                  aria-label="Add shortcut"
                >
                  <div
                    className={`flex items-center justify-center rounded-[13px] transition group-hover:border-[var(--accent)] ${
                      pageWidth < 330 ? 'h-10 w-10' : 'h-11 w-11'
                    }`}
                    style={{
                      background: 'transparent',
                      border: '1.5px dashed var(--border-strong)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <PlusIcon size={17} />
                  </div>
                  <span
                    className="w-full truncate text-center text-[11px] font-medium"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Add
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Serene deep-ocean scroll margin below the fold for the Pod dive easter egg */}
        <div className="relative flex h-36 w-full flex-col items-center justify-end overflow-hidden pb-6 select-none">
          <svg
            viewBox="0 0 1200 60"
            preserveAspectRatio="none"
            className="anim-wave pointer-events-none h-10 w-[112%] opacity-20"
            aria-hidden="true"
          >
            <path
              d="M0 30 Q 150 8, 300 30 T 600 30 T 900 30 T 1200 30 L 1200 60 L 0 60 Z"
              fill="var(--accent)"
            />
          </svg>
          <span
            className="font-display mt-1 text-[11px] opacity-45"
            style={{ color: 'var(--text-muted)' }}
          >
            {isDiving ? 'Splash!' : 'Deep water'}
          </span>
        </div>
      </div>

      {/* Pod dive + splash easter egg */}
      <WaterSplashOverlay active={isDiving} />

      {/* Edit / Add Shortcut Modal */}
      {editing && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center p-4"
          style={{ background: 'rgba(4, 12, 22, 0.52)', backdropFilter: 'blur(4px)' }}
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={submitShortcut}
            onClick={(e) => e.stopPropagation()}
            className="anim-pop w-full max-w-xs rounded-2xl p-4"
            style={{
              background: 'var(--bg-elevated)',
              boxShadow: 'var(--shadow-popover)',
            }}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {editing.isNew ? 'Add shortcut' : 'Edit shortcut'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Close modal"
              >
                <CloseIcon size={13} />
              </button>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={18}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="e.g. Gutenberg"
                  className="h-9 w-full rounded-xl px-3 text-xs outline-none focus:ring-2"
                  style={{
                    background: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-strong)',
                    ['--tw-ring-color' as string]: 'var(--accent)',
                  }}
                  autoFocus
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  URL
                </label>
                <input
                  type="text"
                  required
                  value={editUrl}
                  onChange={(e) => setEditUrl(e.target.value)}
                  placeholder="https://gutenberg.org"
                  className="h-9 w-full rounded-xl px-3 text-xs outline-none focus:ring-2"
                  style={{
                    background: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-strong)',
                    ['--tw-ring-color' as string]: 'var(--accent)',
                  }}
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              {!editing.isNew ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteShortcut(editing.item.id);
                    setEditing(null);
                  }}
                  className="cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-medium transition hover:bg-[var(--bg-hover)]"
                  style={{ color: 'var(--danger)' }}
                >
                  Remove
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium transition hover:bg-[var(--bg-hover)]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition hover:brightness-110"
                  style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
                >
                  Save
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
