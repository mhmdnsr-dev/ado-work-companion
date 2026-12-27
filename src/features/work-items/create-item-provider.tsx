'use client';

import dynamic from 'next/dynamic';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { useConnection } from '@/components/providers';

const CreateItemForm = dynamic(
  () =>
    import('@/features/work-items/create-item-form').then((mod) => ({
      default: mod.CreateItemForm,
    })),
  { ssr: false },
);

export const CreateItemContext = createContext<{
  create: () => void;
  canCreate: boolean;
}>({
  create: () => {},
  canCreate: false,
});

/** Opens the create form: from the phone's tab bar, or a desktop page header. */
export const useCreateItem = () => useContext(CreateItemContext);

export function CreateItemProvider({ children }: { children: ReactNode }) {
  const { settings } = useConnection();
  const [open, setOpen] = useState(false);
  /** Stays mounted once used, so the form can close with its animation. */
  const [used, setUsed] = useState(false);
  const canCreate = Boolean(settings.project?.trim());

  const create = useCallback(() => {
    setUsed(true);
    setOpen(true);
  }, []);
  const value = useMemo(() => ({ create, canCreate }), [create, canCreate]);

  return (
    <CreateItemContext value={value}>
      {children}
      {used && canCreate ? <CreateItemForm open={open} onOpenChange={setOpen} /> : null}
    </CreateItemContext>
  );
}
