'use client';

import { useRef } from 'react';
import { Copy, Share2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

/** Text to check, edit, and copy or share. Its buttons stay in view in a sheet. */
export function ShareableText({
  name,
  text,
  onChange,
  onSent,
}: {
  /** "Standup": names the box and the message after copying. */
  name: string;
  text: string;
  onChange: (text: string) => void;
  /** Copied or shared, so closing loses nothing. */
  onSent: () => void;
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  const canShare = typeof navigator.share === 'function';

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${name} copied`);
      onSent();
    } catch {
      box.current?.select();
      toast.error('Could not copy. The text is selected, so copy it yourself.');
    }
  }

  async function share() {
    try {
      await navigator.share({ text });
      onSent();
    } catch (error) {
      // Closing the share menu is not a failure.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      toast.error('Could not share. Try Copy instead.');
    }
  }

  return (
    <>
      <Textarea
        ref={box}
        aria-label={`${name} text`}
        dir="auto"
        value={text}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-48"
      />
      <div className="sticky bottom-0 -mx-panel flex gap-2 bg-card px-panel pt-3 pb-1">
        <Button
          type="button"
          size="lg"
          className="flex-1"
          disabled={!text.trim()}
          onClick={() => void copy()}
        >
          <Copy className="size-5" aria-hidden />
          Copy
        </Button>
        {canShare ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="flex-1"
            disabled={!text.trim()}
            onClick={() => void share()}
          >
            <Share2 className="size-5" aria-hidden />
            Share
          </Button>
        ) : null}
      </div>
    </>
  );
}
