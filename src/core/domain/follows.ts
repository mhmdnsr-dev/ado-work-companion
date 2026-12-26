import type { NotificationSubscription } from '../types/metadata';

/** What following an item means to Azure DevOps. */
export function followFilter(itemId: number) {
  return { type: 'Artifact', artifactType: 'WorkItem', artifactId: String(itemId) };
}

/** The subscription behind "I follow this item", or undefined when I don't. */
export function findFollow(
  subscriptions: readonly NotificationSubscription[],
  itemId: number,
): NotificationSubscription | undefined {
  return subscriptions.find(
    ({ filter }) =>
      filter?.type === 'Artifact' &&
      // Pull requests are followed the same way.
      filter.artifactType === 'WorkItem' &&
      filter.artifactId === String(itemId),
  );
}
