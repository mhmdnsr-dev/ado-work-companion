import type { ReactNode } from 'react';
import { X } from 'lucide-react';

import { SearchIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** The search box at the top of a page, with its clear button and one more inside. */
export function SearchField({
  label,
  placeholder,
  value,
  onChange,
  onClear,
  children,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (text: string) => void;
  onClear: () => void;
  /** One icon button at the end. */
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        dir="auto"
        enterKeyHint="search"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        placeholder={placeholder}
        className="h-control-field rounded-full border-transparent bg-card ps-11.5 pe-14 text-body not-placeholder-shown:pe-24 [&::-webkit-search-cancel-button]:hidden"
      />
      <div className="absolute inset-y-0 right-1 flex items-center">
        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-muted-foreground"
            aria-label="Clear search"
            onClick={onClear}
          >
            <X className="size-4" />
          </Button>
        ) : null}
        {children}
      </div>
    </div>
  );
}
