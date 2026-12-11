"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction } from "@/app/(auth)/actions";
import { Field, FormAlert, SubmitButton } from "@/components/ui/Form";
import type { FormState } from "@/lib/validation/auth";

export function LoginForm({ next, disabled, initialMessage }: { next: string; disabled: boolean; initialMessage?: string }) {
  const [state, action] = useActionState<FormState, FormData>(signInAction, {
    ok: false,
    message: initialMessage,
  });
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormAlert ok={state.ok} message={state.message} />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
        disabled={disabled}
      />
      <div>
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          errors={state.fieldErrors?.password}
          disabled={disabled}
        />
        <div className="mt-1.5 text-right">
          <Link href="/forgot-password" className="text-xs font-medium text-emerald-700 hover:text-emerald-800">
            Forgot password?
          </Link>
        </div>
      </div>
      <SubmitButton disabled={disabled} pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}
