'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { FormMessage } from '@/components/ui/form-message';

type Feedback = { kind: 'success' | 'error'; text: string; id: number };
type Show = (kind: Feedback['kind'], text: string) => void;

const FeedbackContext = createContext<Show>(() => {});

/** Lets a card action report its result above the list: after a refresh the card may have moved to another tab. */
export function useRequestFeedback(): Show {
  return useContext(FeedbackContext);
}

/**
 * Result line of the last action, kept across `router.refresh()`. Keyed by course and tab in the page, so it
 * clears when the partner switches tab or course. The line takes focus so screen readers hear it after the
 * sheet closes and the card leaves the list.
 */
export function RequestFeedbackProvider({ children }: { children: ReactNode }) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const show = useCallback<Show>((kind, text) => setFeedback((prev) => ({ kind, text, id: (prev?.id ?? 0) + 1 })), []);

  useEffect(() => {
    if (feedback) ref.current?.focus();
  }, [feedback]);

  return (
    <FeedbackContext.Provider value={show}>
      <div ref={ref} tabIndex={-1} className="rounded-input empty:hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        {feedback ? (
          <FormMessage key={feedback.id} kind={feedback.kind}>
            {feedback.text}
          </FormMessage>
        ) : null}
      </div>
      {children}
    </FeedbackContext.Provider>
  );
}
