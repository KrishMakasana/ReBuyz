"use client";

import { useActionState } from "react";
import { forgotPasswordAction, resetPasswordAction } from "@/app/(auth)/actions";
import { Field, FormAlert, SubmitButton } from "@/components/ui/Form";
import type { FormState } from "@/lib/validation/auth";

export function ForgotPasswordForm({ disabled }: { disabled: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(forgotPasswordAction, {});
  if (state.ok) return <FormAlert ok message={state.message} />;
  return (
    <form action={action} className="space-y-4" noValidate>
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
      <SubmitButton disabled={disabled} pendingLabel="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ disabled }: { disabled: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(resetPasswordAction, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormAlert ok={state.ok} message={state.message} />
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        errors={state.fieldErrors?.password}
        hint="At least 8 characters, including a letter and a number."
        disabled={disabled}
      />
      <Field
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        errors={state.fieldErrors?.confirmPassword}
        disabled={disabled}
      />
      <SubmitButton disabled={disabled} pendingLabel="Updating…">
        Update password
      </SubmitButton>
    </form>
  );
}
