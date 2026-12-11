import React from 'react';
import type { Orca } from '../state/useOrca';
import { AspectGame } from './AspectGame';
import { EchoGame } from './EchoGame';
import {
  BarrelRollGame,
  DeepDiveGame,
  PopupPanicGame,
  RamGardenGame,
  ReconnectGame,
  TrackerTagGame,
} from './games/ArcadeGames';
import { AlertCircleIcon, ReloadIcon, ZzzIcon } from './Icons';
import { NewTabPage } from './NewTabPage';
import { BrowserSurface } from '../platform/BrowserSurface';
import { InternalPage } from './InternalPages';
import { BuddyAvatar } from './BuddyAvatar';

export const TabContent: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { activeTab, offline, state, isCompact, isUltrawide, windowSize, zoom, favicons } = orca;

  if (activeTab.kind === 'game') {
    const gameId = activeTab.gameId;
    const best = state.gameHighScores[gameId ?? ''] ?? 0;
    const score = (scoreValue: number) => {
      if (gameId) orca.updateGameScore(gameId, scoreValue);
    };
    switch (gameId) {
      case 'echo':
        return (
          <EchoGame
            onReconnect={() => {
              orca.setOffline(false);
              orca.navigate('orca://newtab');
            }}
            highScore={state.echoHighScore}
            onUpdateHighScore={orca.updateEchoHighScore}
            compact={isCompact}
          />
        );
      case 'aspect':
        return (
          <AspectGame
            onRequestResize={(preset) => {
              if (preset === 'wide') {
                window.orcaDesktop?.setContentSize(1280, 800);
              } else {
                window.orcaDesktop?.setContentSize(420, 760);
              }
            }}
            windowWidth={windowSize.width}
            canResizeWindow
          />
        );
      case 'reconnect':
        return <ReconnectGame best={best} onScore={score} />;
      case 'popup-panic':
        return <PopupPanicGame best={best} onScore={score} />;
      case 'ram-garden':
        return <RamGardenGame best={best} onScore={score} />;
      case 'tracker-tag':
        return <TrackerTagGame best={best} onScore={score} />;
      case 'deep-dive':
        return <DeepDiveGame best={best} onScore={score} />;
      case 'barrel-roll':
        return <BarrelRollGame best={best} onScore={score} />;
      default:
        return null;
    }
  }

  if (offline) {
    return (
      <EchoGame
        onReconnect={() => {
          orca.setOffline(false);
          orca.navigate('orca://newtab');
          orca.reactBuddy('happy', 'Back online! Calm seas.', 2400);
        }}
        highScore={state.echoHighScore}
        onUpdateHighScore={orca.updateEchoHighScore}
        compact={isCompact}
      />
    );
  }

  if (activeTab.status === 'stuck') {
    return (
      <div className="flex h-full w-full items-center justify-center p-5" style={{ background: 'var(--bg-page)' }}>
        <div
          className="anim-pop w-full max-w-sm rounded-2xl p-6 text-center"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-strong)', boxShadow: 'var(--shadow-soft)' }}
        >
          <div
            className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl"
            style={{ background: 'var(--warm-soft)', color: 'var(--warm)' }}
          >
            <AlertCircleIcon size={22} />
          </div>
          <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
            This tab got stuck — reload?
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
              {activeTab.domain}
            </span>{' '}
            stopped responding. Your tab slot and history stay safely saved while you reload it.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => orca.reload(activeTab.id)}
              className="flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold transition hover:brightness-110"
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

  if (activeTab.status === 'asleep') {
    return (
      <div className="flex h-full w-full items-center justify-center p-5" style={{ background: 'var(--bg-page)' }}>
        <div
          className="anim-pop w-full max-w-sm rounded-2xl p-6 text-center"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-soft)' }}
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
          <h2 className="font-display mt-2.5 text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            {activeTab.title}
          </h2>
          <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Orca unloaded this page to reduce memory use. Its address and visit history are saved; page state may reset when
            you reopen it.
          </p>
          <button
            type="button"
            onClick={() => orca.wakeTab(activeTab.id)}
            className="mt-4 cursor-pointer rounded-full px-5 py-2 text-xs font-semibold transition hover:brightness-110"
            style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
          >
            Wake tab
          </button>
        </div>
      </div>
    );
  }

  if (activeTab.kind === 'newtab') {
    return (
      <NewTabPage
        buddy={state.buddy}
        buddyMood={offline && orca.buddyMood === 'idle' ? 'offline' : orca.buddyMood}
        buddyMessage={orca.buddyMessage}
        reactionKey={orca.reactionKey}
        onPetBuddy={orca.petBuddy}
        onOpenBuddyPicker={() => orca.setOpenPopover((prev) => (prev === 'buddy' ? null : 'buddy'))}
        searchEngine={state.searchEngine}
        onChangeSearchEngine={(engine) => orca.updateState({ searchEngine: engine })}
        onNavigate={orca.navigate}
        shortcuts={state.shortcuts}
        onSaveShortcut={orca.saveShortcut}
        onDeleteShortcut={orca.deleteShortcut}
        wallpaper={state.wallpaper}
        isCompact={isCompact}
        isUltrawide={isUltrawide}
        pageWidth={windowSize.width}
        onTriggerParade={orca.triggerParade}
        onTriggerDive={orca.triggerDive}
        isDiving={orca.isDiving}
        isFlopped={orca.isFlopped}
      />
    );
  }

  if (activeTab.kind === 'internal' && activeTab.pageId) {
    return <InternalPage orca={orca} pageId={activeTab.pageId} />;
  }

  if (activeTab.kind === 'site' || activeTab.kind === 'search') {
    return (
      <BrowserSurface
        tabId={activeTab.id}
        url={activeTab.url}
        zoom={zoom}
        isPrivate={Boolean(activeTab.private)}
        onNavigation={orca.handleBrowserNavigation}
        onTitle={orca.handleBrowserTitle}
        onFavicon={orca.handleBrowserFavicon}
        onError={orca.handleBrowserError}
        onLoading={orca.handleBrowserLoading}
        onReload={() => orca.reload(activeTab.id)}
        onGoBack={() => orca.back()}
        onGoForward={() => orca.forward()}
        onNavigateInput={orca.navigate}
      />
    );
  }

  return null;
};
