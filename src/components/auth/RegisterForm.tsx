"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUpAction } from "@/app/(auth)/actions";
import { Field, FormAlert, SubmitButton } from "@/components/ui/Form";
import type { FormState } from "@/lib/validation/auth";

export function RegisterForm({ disabled, intent = "customer" }: { disabled: boolean; intent?: "customer" | "seller" }) {
  const [state, action] = useActionState<FormState, FormData>(signUpAction, {});

  if (state.ok) {
    return <FormAlert ok message={state.message} />;
  }

  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="accountIntent" value={intent} />
      <FormAlert ok={state.ok} message={state.message} />
      <Field label="Full name" name="fullName" autoComplete="name" required defaultValue={state.values?.fullName} errors={e.fullName} disabled={disabled} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} errors={e.email} disabled={disabled} />
      <Field
        label="Mobile number"
        name="phone"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        placeholder="98765 43210"
        defaultValue={state.values?.phone}
        errors={e.phone}
        hint="Optional. Only shared with sellers you order from."
        disabled={disabled}
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        errors={e.password}
        hint="At least 8 characters, including a letter and a number."
        disabled={disabled}
      />
      <Field label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" required errors={e.confirmPassword} disabled={disabled} />
      <div>
        <label className="flex items-start gap-2 text-sm text-slate-600">
          <input type="checkbox" name="terms" className="mt-0.5 h-4 w-4 accent-emerald-600" disabled={disabled} aria-invalid={!!e.terms || undefined} />
          <span>
            I agree to the{" "}
            <Link href="/legal/terms" className="font-medium text-emerald-700 underline">Terms of use</Link> and{" "}
            <Link href="/legal/privacy" className="font-medium text-emerald-700 underline">Privacy policy</Link>.
          </span>
        </label>
        {e.terms && <p className="mt-1 text-xs font-medium text-rose-600">{e.terms[0]}</p>}
      </div>
      <SubmitButton disabled={disabled} pendingLabel="Creating account…">
        {intent === "seller" ? "Create account & continue seller registration" : "Create buyer account"}
      </SubmitButton>
    </form>
  );
}
