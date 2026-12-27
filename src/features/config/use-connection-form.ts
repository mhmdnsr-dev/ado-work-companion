'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import {
  ADO_API,
  DEFAULT_PAT_COOKIE_LIFETIME,
  isPatCookieLifetime,
  type PatCookieLifetime,
} from '@core/constants';
import {
  adoConnectionSchema,
  normalizeOptionalProject,
  type AdoConnectionFormValues,
} from '@core/schemas';
import { AdoClientError } from '@core/types';
import { useConnection } from '@/components/providers';

export function resolvePatCookieLifetime(value: unknown): PatCookieLifetime {
  return isPatCookieLifetime(value) ? value : DEFAULT_PAT_COOKIE_LIFETIME;
}

/** The connection form's values and what its buttons do. Mount it once settings are loaded. */
export function useConnectionForm({
  isSettings,
  onResetComplete,
}: {
  isSettings: boolean;
  onResetComplete?: () => void;
}) {
  const {
    settings,
    health,
    projects,
    projectsError,
    projectsLoading,
    isConfigured,
    hasServerPat,
    saveConfiguration,
    resetConfiguration,
    testConnection,
    loadProjects,
    setActiveProject,
  } = useConnection();

  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [projectTouched, setProjectTouched] = useState(false);
  const autoLoadedProjects = useRef(false);

  const form = useForm<AdoConnectionFormValues>({
    resolver: zodResolver(adoConnectionSchema),
    defaultValues: {
      organization: settings.organization,
      project: settings.project ?? '',
      apiVersion: settings.apiVersion || ADO_API.DEFAULT_VERSION,
      pat: '',
      patCookieLifetime: resolvePatCookieLifetime(settings.patCookieLifetime),
    },
    mode: 'onBlur',
  });

  useEffect(() => {
    form.reset({
      organization: settings.organization,
      project: settings.project ?? '',
      apiVersion: settings.apiVersion || ADO_API.DEFAULT_VERSION,
      pat: '',
      patCookieLifetime: resolvePatCookieLifetime(settings.patCookieLifetime),
    });
  }, [
    form,
    settings.organization,
    settings.project,
    settings.apiVersion,
    settings.patCookieLifetime,
  ]);

  // Settings already has a saved token, so load the project list once when no
  // project is set. This enables the first-project default below.
  useEffect(() => {
    if (!isSettings || autoLoadedProjects.current) return;
    if (!hasServerPat || !settings.organization.trim()) return;
    if (projects.length > 0 || projectsLoading || loadingProjects) return;
    if (form.getValues('project')?.trim()) return;

    autoLoadedProjects.current = true;
    void loadProjects().catch(() => undefined);
  }, [
    form,
    hasServerPat,
    isSettings,
    loadProjects,
    loadingProjects,
    projects.length,
    projectsLoading,
    settings.organization,
  ]);

  // Default to the first project when the user has not chosen one.
  useEffect(() => {
    if (projectTouched) return;
    if (form.getValues('project')?.trim()) return;
    const firstProject = projects[0]?.name;
    if (!firstProject) return;
    form.setValue('project', firstProject, {
      shouldDirty: false,
      shouldValidate: true,
    });
  }, [form, projectTouched, projects]);

  const organization = form.watch('organization');
  const patValue = form.watch('pat');
  const patCookieLifetime = form.watch('patCookieLifetime');
  const canCallApi = Boolean(organization?.trim() && (patValue || hasServerPat));

  function toLiveCredentials(values: AdoConnectionFormValues) {
    return {
      organization: values.organization,
      project: normalizeOptionalProject(values.project),
      apiVersion: values.apiVersion,
      pat: values.pat,
      patCookieLifetime: values.patCookieLifetime,
    };
  }

  async function ensurePatPresent(values: AdoConnectionFormValues): Promise<boolean> {
    if (values.pat.trim() || hasServerPat) return true;
    form.setError('pat', {
      type: 'manual',
      message: 'A personal access token is required',
    });
    toast.error('Please enter your personal access token to continue');
    return false;
  }

  async function onSave(values: AdoConnectionFormValues) {
    const valuesToSave: AdoConnectionFormValues = {
      ...values,
      project:
        values.project.trim() || (!projectTouched ? (projects[0]?.name ?? '') : ''),
    };
    if (!(await ensurePatPresent(valuesToSave))) return;

    setSaving(true);
    try {
      await saveConfiguration(toLiveCredentials(valuesToSave));
      form.setValue('pat', '');
      if (isSettings) toast.success('Connection settings saved');

      if (valuesToSave.organization) {
        try {
          setLoadingProjects(true);
          const list = await loadProjects(
            toLiveCredentials({ ...valuesToSave, pat: valuesToSave.pat }),
          );
          const firstProject = !projectTouched ? list[0]?.name : undefined;
          if (!valuesToSave.project.trim() && firstProject) {
            form.setValue('project', firstProject, {
              shouldDirty: false,
              shouldValidate: true,
            });
            await saveConfiguration(
              toLiveCredentials({ ...valuesToSave, project: firstProject }),
            );
          }
        } catch {
          // `projectsError` says why. A project can still be typed in.
        } finally {
          setLoadingProjects(false);
        }
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Could not save your settings. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function onTestConnection() {
    const valid = await form.trigger(['organization', 'apiVersion']);
    if (!valid) return;

    const values = form.getValues();
    if (!(await ensurePatPresent(values))) return;

    setTesting(true);
    try {
      const result = await testConnection(toLiveCredentials(values));
      form.setValue('pat', '');
      toast.success(
        result.projectCount === 1
          ? 'Connected — 1 project found'
          : `Connected — ${result.projectCount} projects found`,
      );
    } catch (error) {
      if (error instanceof AdoClientError) {
        toast.error(error.message, {
          description: error.suggestions[0],
        });
      } else {
        toast.error(
          error instanceof Error
            ? error.message
            : 'Could not reach Azure DevOps. Please try again.',
        );
      }
    } finally {
      setTesting(false);
    }
  }

  async function onLoadProjects() {
    const valid = await form.trigger(['organization', 'apiVersion']);
    if (!valid) return;

    const values = form.getValues();
    if (!(await ensurePatPresent(values))) return;

    setLoadingProjects(true);
    try {
      const list = await loadProjects(toLiveCredentials(values));
      form.setValue('pat', '');
      toast.success(
        list.length === 1 ? 'Loaded 1 project' : `Loaded ${list.length} projects`,
      );
    } catch (error) {
      if (error instanceof AdoClientError) {
        toast.error(error.message, { description: error.suggestions[0] });
      } else {
        toast.error(
          error instanceof Error
            ? error.message
            : 'Could not load projects. Please try again.',
        );
      }
    } finally {
      setLoadingProjects(false);
    }
  }

  /** Setup's last step: keeps the project that's showing, saved or not. */
  async function saveChosenProject() {
    const project = form.getValues('project').trim();
    if (project !== (settings.project?.trim() ?? '')) await setActiveProject(project);
  }

  async function onReset() {
    await resetConfiguration();
    autoLoadedProjects.current = false;
    setProjectTouched(false);
    form.reset({
      organization: '',
      project: '',
      apiVersion: ADO_API.DEFAULT_VERSION,
      pat: '',
      patCookieLifetime: DEFAULT_PAT_COOKIE_LIFETIME,
    });
    toast.message('Connection settings cleared');
    onResetComplete?.();
  }

  return {
    form,
    health,
    projects,
    projectsError,
    projectsLoading: projectsLoading || loadingProjects,
    isConfigured,
    hasServerPat,
    canCallApi,
    patCookieLifetime,
    testing,
    saving,
    markProjectTouched: () => setProjectTouched(true),
    onSave,
    onTestConnection,
    onLoadProjects,
    onReset,
    saveChosenProject,
  };
}

export type ConnectionForm = ReturnType<typeof useConnectionForm>;
