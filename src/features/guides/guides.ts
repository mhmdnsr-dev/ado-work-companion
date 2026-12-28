/** The public guides under `/help`, in the order they are listed. */
export const GUIDES = [
  {
    slug: 'azure-devops-token',
    title: 'How to create an Azure DevOps token',
    description:
      'Create a personal access token (PAT) in Azure DevOps step by step, choose its permissions, and fix one that is refused.',
    /** The day the text was last checked against Microsoft's documentation. */
    updated: '2026-12-28',
  },
  {
    slug: 'log-hours-azure-devops',
    title: 'How to log hours in Azure DevOps',
    description:
      'What Original Estimate, Remaining Work and Completed Work mean in Azure DevOps, how to log hours on a task, and the mistakes that spoil a burndown.',
    updated: '2026-12-28',
  },
  {
    slug: 'azure-devops-on-phone',
    title: 'How to use Azure DevOps on your phone',
    description:
      'Two ways to update Azure DevOps work items from a phone: Microsoft’s mobile pages in the browser, and a free app you add to your home screen.',
    updated: '2026-12-28',
  },
] as const;

export type Guide = (typeof GUIDES)[number];
export type GuideSlug = Guide['slug'];

export const guidePath = (slug: GuideSlug) => `/help/${slug}`;
