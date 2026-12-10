import { describe, expect, it } from 'vitest';
import {
  GAME_CATALOG,
  INTERNAL_PAGES,
  createDefaultState,
  createGameTab,
  createInternalTab,
  createNewTab,
  extractDomain,
  inferFaviconFromDomain,
  isProbablyUrl,
  migratePersistedState,
  prettyTitleFromUrl,
  searchUrlFor,
} from '../defaults';

describe('url helpers', () => {
  it('detects URLs, orca pages and search text', () => {
    expect(isProbablyUrl('example.com')).toBe(true);
    expect(isProbablyUrl('https://example.com/path')).toBe(true);
    expect(isProbablyUrl('orca://settings')).toBe(true);
    expect(isProbablyUrl('hello world')).toBe(false);
    expect(isProbablyUrl('not a url')).toBe(false);
  });

  it('extracts domains without www', () => {
    expect(extractDomain('https://www.example.com/a')).toBe('example.com');
    expect(extractDomain('http://sub.example.co.uk/x')).toBe('sub.example.co.uk');
    expect(extractDomain('orca://settings')).toBe('orca://settings');
  });

  it('builds search URLs for each engine', () => {
    expect(searchUrlFor('google', 'orca browser')).toBe('https://www.google.com/search?q=orca%20browser');
    expect(searchUrlFor('duckduckgo', 'privacy')).toBe('https://duckduckgo.com/?q=privacy');
    expect(searchUrlFor('bing', 'x')).toBe('https://www.bing.com/search?q=x');
  });

  it('infers favicons for known properties', () => {
    expect(inferFaviconFromDomain('en.wikipedia.org')).toBe('wiki');
    expect(inferFaviconFromDomain('developer.mozilla.org')).toBe('mdn');
    expect(inferFaviconFromDomain('github.com')).toBe('github');
    expect(inferFaviconFromDomain('orca://settings')).toBe('settings');
    expect(inferFaviconFromDomain('unknown.example.org')).toBe('globe');
  });

  it('titles known pages', () => {
    expect(prettyTitleFromUrl('https://en.wikipedia.org/wiki/Orca')).toContain('Wikipedia');
    expect(prettyTitleFromUrl('https://example.com/')).toBe('Example');
  });
});

describe('state factory', () => {
  it('creates a single new tab by default', () => {
    const state = createDefaultState();
    expect(state.tabs).toHaveLength(1);
    expect(state.tabs[0].kind).toBe('newtab');
    expect(state.activeTabId).toBe(state.tabs[0].id);
    expect(state.tabLayout).toBe('auto');
    expect(state.shieldLevel).toBe('medium');
  });

  it('creates game and internal tabs with history', () => {
    const game = createGameTab('reconnect');
    expect(game.kind).toBe('game');
    expect(game.gameId).toBe('reconnect');
    expect(game.history).toHaveLength(1);
    const internal = createInternalTab('settings');
    expect(internal.kind).toBe('internal');
    expect(internal.pageId).toBe('settings');
    expect(internal.favicon).toBe(INTERNAL_PAGES.settings.favicon);
  });

  it('migrates legacy state without losing tabs', () => {
    const legacy = {
      tabs: [
        {
          id: 't1',
          title: 'Legacy',
          url: 'https://example.com',
          domain: 'example.com',
          favicon: 'globe',
          kind: 'site',
          status: 'awake',
          blockedCount: 0,
          history: [],
          historyIndex: 0,
        },
      ],
      activeTabId: 't1',
    };
    const migrated = migratePersistedState(legacy as unknown as Record<string, unknown>);
    expect(migrated.tabs).toHaveLength(1);
    expect(migrated.tabs[0].history.length).toBeGreaterThan(0);
    expect(migrated.tabs[0].history[0].url).toBe('https://example.com');
    expect(migrated.language).toBe('en');
    expect(migrated.experimental.smoothScrolling).toBe(true);
  });

  it('falls back to the first tab when the active id is missing', () => {
    const state = migratePersistedState({
      tabs: [
        { id: 'a', title: 'A', url: 'https://a.com', domain: 'a.com', favicon: 'globe', kind: 'site', status: 'awake', blockedCount: 0, history: [], historyIndex: 0 },
        { id: 'b', title: 'B', url: 'https://b.com', domain: 'b.com', favicon: 'globe', kind: 'site', status: 'awake', blockedCount: 0, history: [], historyIndex: 0 },
      ],
      activeTabId: 'missing',
    } as unknown as Record<string, unknown>);
    expect(state.activeTabId).toBe('a');
  });

  it('new tab factory is deterministic enough for session restore', () => {
    const tab = createNewTab('fixed-id');
    expect(tab.id).toBe('fixed-id');
    expect(tab.url).toBe('orca://newtab');
    expect(tab.historyIndex).toBe(0);
  });
});

describe('game catalog', () => {
  it('contains exactly eight playable games', () => {
    expect(GAME_CATALOG).toHaveLength(8);
    const ids = GAME_CATALOG.map((game) => game.id);
    expect(new Set(ids).size).toBe(8);
    for (const id of ['echo', 'aspect', 'reconnect', 'popup-panic', 'ram-garden', 'tracker-tag', 'deep-dive', 'barrel-roll']) {
      expect(ids).toContain(id);
    }
  });

  it('keeps the two original games marked as original', () => {
    const echo = GAME_CATALOG.find((game) => game.id === 'echo');
    const aspect = GAME_CATALOG.find((game) => game.id === 'aspect');
    expect(echo?.source).toBe('original');
    expect(aspect?.source).toBe('original');
  });
});
