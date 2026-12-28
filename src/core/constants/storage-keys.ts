/**
 * localStorage / AsyncStorage key names.
 * Kept in `core` so web and a future Expo client share identical keys.
 */
export const STORAGE_KEYS = {
  ORGANIZATION: 'ado.organization',
  PROJECT: 'ado.project',
  API_VERSION: 'ado.apiVersion',
  THEME: 'ado.theme',
  PAT_COOKIE_LIFETIME: 'ado.patCookieLifetime',
  REMEMBER_PAT: 'ado.rememberPat',
  PAT: 'ado.pat',
  /** Retired 2026-12 (the page shortcuts repeated the navigation); only cleared. */
  FAVORITES: 'ado.favorites',
  CONNECTION_STATUS: 'ado.connectionStatus',
  WORK_ITEM_FILTERS: 'ado.workItemFilters',
  WORK_ITEM_TREE_COLLAPSED: 'ado.workItemTreeCollapsed',
  INBOX_SEEN: 'ado.inboxSeen',
  NUDGES_DISMISSED: 'ado.nudgesDismissed',
  STORY_COLORS: 'ado.storyColors',
  SAVED_ITEMS: 'ado.savedItems',
  SEEN_ITEMS: 'ado.seenItems',
  DAILY_TARGET: 'ado.dailyTarget',
  WORK_DAYS: 'ado.workDays',
  TIMERS: 'ado.timers',
  KEEP_OFFLINE: 'ado.keepOffline',
  OFFLINE_OFFER: 'ado.offlineOffer',
  TASK_TEMPLATES: 'ado.taskTemplates',
  QUICK_REPLIES: 'ado.quickReplies',
  DASHBOARD_TEAM: 'ado.dashboardTeam',
  DASHBOARD_MEMBER: 'ado.dashboardMember',
  /** The team the app worked out, so it needn't on every visit. */
  LIKELY_TEAM: 'ado.likelyTeam',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];
