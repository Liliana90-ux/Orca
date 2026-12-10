import React from 'react';
import {
  BrowserTab,
  BuddyId,
  BuddyMood,
  SearchEngineId,
  ShortcutItem,
  WallpaperId,
} from '../types/orca';
import { AspectGame } from './AspectGame';
import { BuddyAvatar } from './BuddyAvatar';
import { EchoGame } from './EchoGame';
import {
  AlertCircleIcon,
  ReloadIcon,
  ZzzIcon,
} from './Icons';
import { NewTabPage } from './NewTabPage';
import { BrowserSurface } from '../platform/BrowserSurface';

interface TabContentProps {
  tab: BrowserTab;
  offline: boolean;
  onReconnect: () => void;
  onReloadTab: (tabId: string) => void;
  onWakeTab: (tabId: string) => void;
  onNavigate: (input: string) => void;
  buddy: BuddyId;
  buddyMood: BuddyMood;
  buddyMessage: string | null;
  reactionKey: number;
  onPetBuddy: () => void;
  onOpenBuddyPicker: () => void;
  searchEngine: SearchEngineId;
  onChangeSearchEngine: (engine: SearchEngineId) => void;
  shortcuts: ShortcutItem[];
  onSaveShortcut: (item: ShortcutItem, isNew: boolean) => void;
  onDeleteShortcut: (id: string) => void;
  wallpaper: WallpaperId;
  isCompact: boolean;
  isUltrawide: boolean;
  pageWidth: number;
  windowWidth: number;
  canResizeWindow: boolean;
  onRequestResize: (preset: 'wide' | 'narrow') => void;
  onTriggerParade: () => void;
  onTriggerDive: () => void;
  isDiving: boolean;
  isFlopped: boolean;
  echoHighScore: number;
  onUpdateEchoHighScore: (score: number) => void;
  onBrowserNavigation: (tabId: string, url: string, title?: string, canGoBack?: boolean) => void;
  onBrowserTitle: (tabId: string, title: string) => void;
}

export const TabContent: React.FC<TabContentProps> = ({
  tab,
  offline,
  onReconnect,
  onReloadTab,
  onWakeTab,
  onNavigate,
  buddy,
  buddyMood,
  buddyMessage,
  reactionKey,
  onPetBuddy,
  onOpenBuddyPicker,
  searchEngine,
  onChangeSearchEngine,
  shortcuts,
  onSaveShortcut,
  onDeleteShortcut,
  wallpaper,
  isCompact,
  isUltrawide,
  pageWidth,
  windowWidth,
  canResizeWindow,
  onRequestResize,
  onTriggerParade,
  onTriggerDive,
  isDiving,
  isFlopped,
  echoHighScore,
  onUpdateEchoHighScore,
  onBrowserNavigation,
  onBrowserTitle,
}) => {
  // Hidden game: Aspect
  if (tab.kind === 'aspect') {
    return (
      <AspectGame
        onRequestResize={onRequestResize}
        windowWidth={windowWidth}
        canResizeWindow={canResizeWindow}
      />
    );
  }

  // Offline mode or offline tab: Echo sonar game
  if (offline || tab.kind === 'offline') {
    return (
      <EchoGame
        onReconnect={onReconnect}
        highScore={echoHighScore}
        onUpdateHighScore={onUpdateEchoHighScore}
        compact={isCompact}
      />
    );
  }

  // Stuck tab card
  if (tab.status === 'stuck') {
    return (
      <div
        className="flex h-full w-full items-center justify-center p-5"
        style={{ background: 'var(--bg-page)' }}
      >
        <div
          className="anim-pop w-full max-w-sm rounded-2xl p-6 text-center"
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-strong)',
            boxShadow: 'var(--shadow-soft)',
          }}
        >
          <div
            className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl"
            style={{ background: 'var(--warm-soft)', color: 'var(--warm)' }}
          >
            <AlertCircleIcon size={22} />
          </div>
          <h2
            className="font-display text-lg font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            This tab got stuck — reload?
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
              {tab.domain}
            </span>{' '}
            stopped responding. Your tab slot and history stay safely saved while you reload it.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onReloadTab(tab.id)}
              className="flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold transition hover:brightness-110 active:scale-95"
              style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
            >
              <ReloadIcon size={14} />
              <span>Reload tab</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Asleep (memory-saved) tab view
  if (tab.status === 'asleep') {
    return (
      <div
        className="flex h-full w-full items-center justify-center p-5"
        style={{ background: 'var(--bg-page)' }}
      >
        <div
          className="anim-pop w-full max-w-sm rounded-2xl p-6 text-center"
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-soft)',
          }}
        >
          <div className="mx-auto mb-2 flex items-center justify-center">
            <BuddyAvatar buddy="nimbus" mood="idle" size={68} />
          </div>
          <div
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <ZzzIcon size={14} />
            <span>Page unloaded</span>
          </div>
          <h2
            className="font-display mt-2.5 text-base font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {tab.title}
          </h2>
          <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Orca unloaded this page to reduce memory use. Its address and visit history are saved; page state may reset when you reopen it.
          </p>
          <button
            type="button"
            onClick={() => onWakeTab(tab.id)}
            className="mt-4 cursor-pointer rounded-full px-5 py-2 text-xs font-semibold transition hover:brightness-110 active:scale-95"
            style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
          >
            Wake tab
          </button>
        </div>
      </div>
    );
  }

  // Main New Tab Page
  if (tab.kind === 'newtab') {
    return (
      <NewTabPage
        buddy={buddy}
        buddyMood={buddyMood}
        buddyMessage={buddyMessage}
        reactionKey={reactionKey}
        onPetBuddy={onPetBuddy}
        onOpenBuddyPicker={onOpenBuddyPicker}
        searchEngine={searchEngine}
        onChangeSearchEngine={onChangeSearchEngine}
        onNavigate={onNavigate}
        shortcuts={shortcuts}
        onSaveShortcut={onSaveShortcut}
        onDeleteShortcut={onDeleteShortcut}
        wallpaper={wallpaper}
        isCompact={isCompact}
        isUltrawide={isUltrawide}
        pageWidth={pageWidth}
        onTriggerParade={onTriggerParade}
        onTriggerDive={onTriggerDive}
        isDiving={isDiving}
        isFlopped={isFlopped}
      />
    );
  }

  // Actual website and search rendering is provided by the platform browser engine.
  if (tab.kind === 'site' || tab.kind === 'search') {
    return (
      <BrowserSurface
        tabId={tab.id}
        url={tab.url}
        onNavigation={onBrowserNavigation}
        onTitle={onBrowserTitle}
      />
    );
  }

  return null;
};
