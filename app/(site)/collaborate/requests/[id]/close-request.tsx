"use client";

import { ConfirmDialog } from "@/components/collab/confirm-dialog";
import { Button } from "@/components/ui/button";
import { DECLINE, REPLY_NOTE_MAX, WITHDRAW } from "@/lib/collab";
import { declineRequestAction, withdrawRequestAction } from "../actions";

/* The two ways a request ends with nothing shared. Neither can be taken
   back, so each asks first. */

export function DeclineRequest({ id, businessName }: { id: string; businessName: string }) {
  return (
    <ConfirmDialog
      trigger={<Button size="pill" variant="outline" className="max-sm:flex-1" />}
      title={DECLINE.title(businessName)}
      description={DECLINE.body}
      note={{ label: DECLINE.note, hint: DECLINE.noteHint, max: REPLY_NOTE_MAX }}
      keep={DECLINE.keep}
      confirm={DECLINE.confirm}
      working={DECLINE.working}
      action={(note) => declineRequestAction(id, note)}
      done={{ title: DECLINE.done }}
    >
      {DECLINE.action}
    </ConfirmDialog>
  );
}

export function WithdrawRequest({ id, creatorName }: { id: string; creatorName: string }) {
  return (
    <ConfirmDialog
      trigger={<Button size="pill" variant="outline" className="w-full sm:w-auto" />}
      title={WITHDRAW.title(creatorName)}
      description={WITHDRAW.body}
      keep={WITHDRAW.keep}
      confirm={WITHDRAW.confirm}
      working={WITHDRAW.working}
      action={() => withdrawRequestAction(id)}
      done={{ title: WITHDRAW.done }}
    >
      {WITHDRAW.action}
    </ConfirmDialog>
  );
}
