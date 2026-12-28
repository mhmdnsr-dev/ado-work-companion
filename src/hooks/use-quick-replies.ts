'use client';

import { STORAGE_KEYS } from '@core/constants';
import { parseQuickReplies } from '@core/domain';
import { storedList } from '@/hooks/stored-list';

/** My phrases under the comment box, on this device, in my order. */
export const useQuickReplies = storedList(STORAGE_KEYS.QUICK_REPLIES, parseQuickReplies);
