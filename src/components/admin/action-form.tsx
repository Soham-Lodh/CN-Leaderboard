"use client";

import { useEffect, useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { AdminFormState } from "@/app/admin/actions";

/**
 * One shared wrapper per admin mutation form: state comes from the
 * server action (useActionState), the button shows pending, and only
 * this form's own result is displayed.
 */
export function ActionForm({
  action,
  children,
  submitLabel,
  className,
  successTone = "plain",
  resetOnSuccess = false,
  onSuccess,
  onIdempotencyConflict,
}: {
  action: (state: AdminFormState, formData: FormData) => Promise<AdminFormState>;
  children: React.ReactNode;
  submitLabel: string;
  className?: string;
  successTone?: "plain" | "accent";
  resetOnSuccess?: boolean;
  /** Called once when this form commits successfully (e.g. close a modal). */
  onSuccess?: () => void;
  /** Called when the server reports the idempotency key was reused for a
      different payload; the caller should regenerate the key. */
  onIdempotencyConflict?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle", message: "" });

  useEffect(() => {
    if (state.status === "ok" && onSuccess) onSuccess();
    // The callback regenerating the idempotency key for a retry must
    // run before this form can be submitted again; it is idempotent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);

  useEffect(() => {
    if (state.status === "error" && (state.data?.code as string | undefined) === "IDEMPOTENCY_CONFLICT" && onIdempotencyConflict) {
      onIdempotencyConflict();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction} className={className} aria-busy={pending}>
      {children}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-white transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? (
            <>
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              <span>Working…</span>
            </>
          ) : (
            <span>{submitLabel}</span>
          )}
        </button>
        {state.status !== "idle" && state.message ? (
          <p
            role="status"
            className={
              state.status === "ok"
                ? `text-sm font-medium ${successTone === "accent" ? "text-success" : "text-muted"}`
                : "text-sm font-medium text-danger"
            }
          >
            {state.message}
          </p>
        ) : null}
        {state.fields ? (
          <p className="text-xs text-danger">
            {Object.entries(state.fields)
              .map(([field, messages]) => `${field === "_" ? "" : `${field}: `}${messages.join("; ")}`)
              .join(" — ")}
          </p>
        ) : null}
      </div>
      {resetOnSuccess && state.status === "ok" ? <input type="hidden" className="reset-signal" value="1" /> : null}
    </form>
  );
}
