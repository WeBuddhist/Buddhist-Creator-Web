import { useState } from "react";
import type { FieldErrors } from "@/lib/collab";

const NONE: ReadonlySet<string> = new Set();

/* What a refused form still has to say. The server's messages, less those
   the person has since answered: changing an answer takes its message
   away, rather than leaving it up until the next try. */
export function useFormErrors<Field extends string>(refused: FieldErrors<Field> | null) {
  const [answered, setAnswered] = useState<ReadonlySet<string>>(NONE);
  const errors = (
    refused ? Object.fromEntries(Object.entries(refused).filter(([key]) => !answered.has(key))) : {}
  ) as FieldErrors<Field>;
  return {
    errors,
    answer: (...fields: Field[]) => {
      if (refused) setAnswered((previous) => new Set([...previous, ...fields]));
    },
    /** Called as the form is sent again: every message starts over. */
    reset: () => setAnswered(NONE),
  };
}
