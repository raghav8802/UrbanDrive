"use client";

import { createContext, startTransition, useActionState, useContext, type ReactNode } from "react";
import type { FormAction, FormState } from "@/lib/form-state";

const Ctx = createContext<{ errors: Record<string, string>; pending: boolean }>({ errors: {}, pending: false });

/** Submits to a server action and keeps what was typed when the server finds a problem. */
export function ActionForm({ action, submit, busy = "Saving…", className, children, footer }: {
  action: FormAction; submit: string; busy?: string; className?: string; children: ReactNode; footer?: ReactNode;
}) {
  const [state, dispatch, pending] = useActionState<FormState, FormData>(action, {});
  return (
    <Ctx value={{ errors: state.errors ?? {}, pending }}>
      <form
        className={className}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => dispatch(data));
        }}
      >
        {children}
        <div role="status" aria-live="polite">
          {!pending && state.error && <p className="notice bad">{state.error}</p>}
          {!pending && state.ok && <p className="notice good">{state.ok}</p>}
        </div>
        <div className="form-end">
          <button className="btn primary" disabled={pending}>{pending ? busy : submit}</button>
          {footer}
        </div>
      </form>
    </Ctx>
  );
}

export function Field({ name, label, hint, children, wide }: { name: string; label: string; hint?: string; children: ReactNode; wide?: boolean }) {
  const error = useContext(Ctx).errors[name];
  return (
    <label className={`field${wide ? " wide" : ""}${error ? " has-error" : ""}`}>
      <span className="label">{label}</span>
      {children}
      {error ? <span className="error">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </label>
  );
}

export function FieldError({ name }: { name: string }) {
  const error = useContext(Ctx).errors[name];
  return error ? <span className="error">{error}</span> : null;
}
