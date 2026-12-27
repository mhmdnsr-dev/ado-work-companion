'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { onlineManager, useQueryClient } from '@tanstack/react-query';

import { AzureDevOpsApi } from '@core/api';
import {
  ADO_API,
  DEFAULT_PAT_COOKIE_LIFETIME,
  STORAGE_KEYS,
  type PatCookieLifetime,
} from '@core/constants';
import {
  clearConnectionLocalState,
  emptyClientSettings,
  loadConnectionHealth,
  loadPersistedSettings,
  saveConnectionHealth,
  savePersistedSettings,
} from '@core/domain';
import type { AdoPersistedSettings } from '@core/schemas';
import type {
  ConnectionHealth,
  TeamProjectReference,
  ThemePreference,
} from '@core/types';
import { createFetchHttpClient, createLocalStorageAdapter } from '@/lib/adapters';
import {
  clearPatCookie,
  fetchPatStatus,
  savePatCookie,
  signInFromLocalEnv,
} from '@/lib/config-api';
import { keepsOffline, setKeepOffline } from '@/hooks/use-keep-offline';
import { checkConnection } from '@/lib/connectivity';
import { forgetQueue } from '@/lib/offline-queue';
import { forgetWork, restoreWork } from '@/lib/offline-work';

/** Live form values — org prefs → localStorage; PAT → HttpOnly cookie via /api/config. */
export interface LiveConnectionCredentials {
  organization: string;
  project?: string;
  apiVersion: string;
  /** Empty keeps the existing HttpOnly PAT cookie when one already exists. */
  pat: string;
  /** How long the encrypted PAT cookie should live on this device. */
  patCookieLifetime?: PatCookieLifetime;
}

interface ConnectionContextValue {
  hydrated: boolean;
  settings: AdoPersistedSettings;
  /** Always empty after hydrate — PAT is never kept in React state long-term. */
  pat: string;
  hasServerPat: boolean;
  health: ConnectionHealth;
  projects: TeamProjectReference[];
  projectsError: string | null;
  projectsLoading: boolean;
  api: AzureDevOpsApi | null;
  isConfigured: boolean;
  saveConfiguration: (input: LiveConnectionCredentials) => Promise<AzureDevOpsApi | null>;
  resetConfiguration: () => Promise<void>;
  testConnection: (
    credentials?: LiveConnectionCredentials,
  ) => Promise<{ projectCount: number }>;
  loadProjects: (
    credentials?: LiveConnectionCredentials,
  ) => Promise<TeamProjectReference[]>;
  /** Updates the active project scope in localStorage and rebuilds the API client. */
  setActiveProject: (projectName: string | undefined) => Promise<void>;
  setThemePreference: (theme: ThemePreference) => Promise<void>;
}

const ConnectionContext = createContext<ConnectionContextValue | null>(null);

function createApi(params: {
  organization: string;
  project?: string;
  apiVersion: string;
}): AzureDevOpsApi {
  return new AzureDevOpsApi({
    http: createFetchHttpClient(),
    organization: params.organization,
    project: params.project,
    apiVersion: params.apiVersion,
    proxyBaseUrl: '/api/ado',
    analyticsProxyBaseUrl: '/api/analytics',
  });
}

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const storage = useMemo(() => createLocalStorageAdapter(), []);
  const [hydrated, setHydrated] = useState(false);
  const [settings, setSettings] = useState<AdoPersistedSettings>(emptyClientSettings());
  const [hasServerPat, setHasServerPat] = useState(false);
  const [health, setHealth] = useState<ConnectionHealth>({ status: 'unconfigured' });
  const [projects, setProjects] = useState<TeamProjectReference[]>([]);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [api, setApi] = useState<AzureDevOpsApi | null>(null);

  const rebuildApi = useCallback(
    (next: { organization: string; project?: string; apiVersion: string }) => {
      if (!next.organization.trim()) {
        setApi(null);
        return null;
      }
      const instance = createApi({
        organization: next.organization.trim(),
        project: next.project?.trim() || undefined,
        apiVersion: next.apiVersion.trim() || ADO_API.DEFAULT_VERSION,
      });
      setApi(instance);
      return instance;
    },
    [],
  );

  /** Counts signing in and out here, which is newer than an answer on its way. */
  const tokenChanges = useRef(0);
  const checkToken = useCallback(async () => {
    const before = tokenChanges.current;
    const { hasPat } = await fetchPatStatus();
    if (tokenChanges.current !== before) return;
    setHasServerPat(hasPat);
    if (hasPat) return;
    setHealth({ status: 'unconfigured' });
    // The next person to sign in must not see this work, not even for a moment.
    queryClient.clear();
    await forgetWork();
  }, [queryClient]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      let persisted = await loadPersistedSettings(storage);
      const localHealth = await loadConnectionHealth(storage);

      // Purge any legacy plaintext PAT from older builds.
      await storage.removeItem(STORAGE_KEYS.PAT);
      await storage.removeItem(STORAGE_KEYS.REMEMBER_PAT);

      // Next.js drops this branch from production builds.
      if (process.env.NODE_ENV === 'development' && !persisted.organization) {
        const known = await fetchPatStatus().catch(() => null);
        const local = known?.hasPat ? null : await signInFromLocalEnv().catch(() => null);
        if (local) {
          persisted = { ...persisted, ...local };
          await savePersistedSettings(storage, persisted);
        }
      }

      // Someone who set up the app before starts at once, with or without a
      // connection. The server says below whether the token is still there.
      const returning = Boolean(persisted.organization);
      if (returning && keepsOffline())
        await restoreWork(queryClient, persisted.organization);

      if (cancelled) return;

      setSettings(persisted);
      setHasServerPat(returning);
      setHealth(
        returning
          ? localHealth.status === 'unconfigured'
            ? { status: 'unknown' }
            : localHealth
          : { status: 'unconfigured' },
      );
      if (returning) {
        rebuildApi({
          organization: persisted.organization,
          project: persisted.project,
          apiVersion: persisted.apiVersion || ADO_API.DEFAULT_VERSION,
        });
      }
      setHydrated(true);

      // No answer isn't "no token". Asked again when the connection returns.
      if (onlineManager.isOnline()) await checkToken().catch(checkConnection);
    })();

    return () => {
      cancelled = true;
    };
  }, [checkToken, queryClient, rebuildApi, storage]);

  // The token may have expired while there was no connection.
  useEffect(
    () =>
      onlineManager.subscribe((online) => {
        if (online) void checkToken().catch(() => undefined);
      }),
    [checkToken],
  );

  const saveConfiguration = useCallback(
    async (input: LiveConnectionCredentials) => {
      const patCookieLifetime =
        input.patCookieLifetime ??
        settings.patCookieLifetime ??
        DEFAULT_PAT_COOKIE_LIFETIME;

      const nextSettings: AdoPersistedSettings = {
        organization: input.organization.trim(),
        project: input.project?.trim() || undefined,
        apiVersion: input.apiVersion.trim() || ADO_API.DEFAULT_VERSION,
        theme: settings.theme,
        patCookieLifetime,
      };

      if (nextSettings.organization !== settings.organization) await forgetWork();
      await savePersistedSettings(storage, nextSettings);
      setSettings(nextSettings);

      tokenChanges.current += 1;
      const patStatus = await savePatCookie(input.pat.trim(), patCookieLifetime);
      tokenChanges.current += 1;
      setHasServerPat(patStatus.hasPat);

      if (!patStatus.hasPat || !nextSettings.organization) {
        setApi(null);
        setHealth({ status: 'unconfigured' });
        return null;
      }

      if (health.status === 'unconfigured') {
        setHealth({ status: 'unknown' });
      }

      return rebuildApi({
        organization: nextSettings.organization,
        project: nextSettings.project,
        apiVersion: nextSettings.apiVersion,
      });
    },
    [
      health.status,
      rebuildApi,
      settings.organization,
      settings.patCookieLifetime,
      settings.theme,
      storage,
    ],
  );

  const resetConfiguration = useCallback(async () => {
    tokenChanges.current += 1;
    // First, so it is gone even if the server can't be reached.
    setKeepOffline(false);
    await forgetWork();
    await forgetQueue().catch(() => undefined);
    await clearPatCookie();
    queryClient.clear();
    await clearConnectionLocalState(storage, { keepTheme: true });
    setSettings(emptyClientSettings(settings.theme));
    setHasServerPat(false);
    setHealth({ status: 'unconfigured' });
    setProjects([]);
    setProjectsError(null);
    setApi(null);
  }, [queryClient, settings.theme, storage]);

  const resolveApi = useCallback(
    async (credentials?: LiveConnectionCredentials): Promise<AzureDevOpsApi> => {
      if (credentials) {
        const instance = await saveConfiguration(credentials);
        if (!instance) {
          throw new Error('Please save your organization and access token first.');
        }
        return instance;
      }
      if (!api) {
        throw new Error('Please save your connection settings first.');
      }
      return api;
    },
    [api, saveConfiguration],
  );

  const testConnection = useCallback(
    async (credentials?: LiveConnectionCredentials) => {
      const client = await resolveApi(credentials);

      try {
        const result = await client.testConnection();
        const nextHealth: ConnectionHealth = {
          status: 'connected',
          checkedAt: new Date().toISOString(),
          message: `Connected — ${result.data.projectCount} project${result.data.projectCount === 1 ? '' : 's'} available`,
          organizationName: result.data.organization,
        };
        setHealth(nextHealth);
        await saveConnectionHealth(storage, nextHealth);
        setProjects(result.data.projects);
        setProjectsError(null);
        return { projectCount: result.data.projectCount };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Connection failed';
        const nextHealth: ConnectionHealth = {
          status: 'failed',
          checkedAt: new Date().toISOString(),
          message,
        };
        setHealth(nextHealth);
        await saveConnectionHealth(storage, nextHealth);
        throw error;
      }
    },
    [resolveApi, storage],
  );

  const loadProjects = useCallback(
    async (credentials?: LiveConnectionCredentials) => {
      const client = await resolveApi(credentials);

      setProjectsLoading(true);
      setProjectsError(null);
      try {
        const result = await client.listProjects();
        setProjects(result.data);
        return result.data;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Failed to load projects';
        setProjectsError(message);
        throw error;
      } finally {
        setProjectsLoading(false);
      }
    },
    [resolveApi],
  );

  const setActiveProject = useCallback(
    async (projectName: string | undefined) => {
      if (!settings.organization.trim()) {
        throw new Error('Save your organization before selecting a project.');
      }

      const next: AdoPersistedSettings = {
        ...settings,
        project: projectName?.trim() || undefined,
      };
      setSettings(next);
      await savePersistedSettings(storage, next);
      rebuildApi({
        organization: next.organization,
        project: next.project,
        apiVersion: next.apiVersion,
      });
    },
    [rebuildApi, settings, storage],
  );

  const setThemePreference = useCallback(
    async (theme: ThemePreference) => {
      const next = { ...settings, theme };
      setSettings(next);
      await savePersistedSettings(storage, next);
    },
    [settings, storage],
  );

  const value = useMemo<ConnectionContextValue>(
    () => ({
      hydrated,
      settings,
      pat: '',
      hasServerPat,
      health,
      projects,
      projectsError,
      projectsLoading,
      api,
      isConfigured: Boolean(settings.organization && hasServerPat),
      saveConfiguration,
      resetConfiguration,
      testConnection,
      loadProjects,
      setActiveProject,
      setThemePreference,
    }),
    [
      hydrated,
      settings,
      hasServerPat,
      health,
      projects,
      projectsError,
      projectsLoading,
      api,
      saveConfiguration,
      resetConfiguration,
      testConnection,
      loadProjects,
      setActiveProject,
      setThemePreference,
    ],
  );

  return (
    <ConnectionContext.Provider value={value}>{children}</ConnectionContext.Provider>
  );
}

export function useConnection(): ConnectionContextValue {
  const ctx = useContext(ConnectionContext);
  if (!ctx) {
    throw new Error('useConnection must be used within ConnectionProvider');
  }
  return ctx;
}
