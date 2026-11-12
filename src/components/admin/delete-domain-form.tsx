"use client";

import { useActionState, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import type { AdminFormState } from "@/app/admin/actions";

/**
 * Permanent domain deletion. The submit button stays disabled until the
 * typed confirmation matches the exact domain name, and shows a spinner
 * plus progress copy while the server action runs. The server re-checks
 * the name and the actor's role — this is convenience, not the guard.
 */
export function DeleteDomainForm({
  action,
  domainId,
  domainName,
}: {
  action: (state: AdminFormState, formData: FormData) => Promise<AdminFormState>;
  domainId: string;
  domainName: string;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle", message: "" });
  const [confirmName, setConfirmName] = useState("");
  const matches = confirmName.trim() === domainName;
  const fieldError = state.fields?.confirmName?.join("; ");

  return (
    <form action={formAction} className="space-y-2" aria-busy={pending}>
      <input type="hidden" name="domainId" value={domainId} />
      <label className="block space-y-1">
        <span className="text-xs font-medium">Type the exact domain name to confirm deletion</span>
        <input
          name="confirmName"
          required
          maxLength={80}
          autoComplete="off"
          value={confirmName}
          onChange={(event) => setConfirmName(event.target.value)}
          disabled={pending}
          aria-label={`Type ${domainName} to confirm permanent deletion`}
          aria-invalid={confirmName.length > 0 && !matches}
          placeholder={domainName}
          className="input-base disabled:opacity-60"
        />
      </label>
      <p className="text-xs text-muted">
        Deletes this domain and everything tied to it — memberships, members that belong to no other
        domain (with their score records), staff assignments, import batches, score records and all
        audit entries of this domain — irreversibly. Use Archive instead to keep domain data.
        President/VP only.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending || !matches}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-danger px-4 text-sm font-semibold text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? (
            <>
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              <span>Deleting domain and all its data…</span>
            </>
          ) : (
            <>
              <Trash2 size={16} aria-hidden="true" />
              <span>Delete permanently</span>
            </>
          )}
        </button>
        {!matches && !pending && state.status === "idle" ? (
          <p className="text-xs text-faint">Type the name above to enable deletion.</p>
        ) : null}
        {state.status !== "idle" && state.message ? (
          <p role="status" className={state.status === "ok" ? "text-sm font-medium text-muted" : "text-sm font-medium text-danger"}>
            {state.message}
          </p>
        ) : null}
        {fieldError ? <p className="text-xs text-danger">confirmName: {fieldError}</p> : null}
      </div>
    </form>
  );
}
