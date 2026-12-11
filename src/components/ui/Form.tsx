"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import type { InputHTMLAttributes, ReactNode } from "react";

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  errors?: string[];
  hint?: ReactNode;
}

export function Field({ label, name, errors, hint, id, className = "", ...props }: FieldProps) {
  const fieldId = id ?? name;
  const errId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const invalid = !!errors?.length;
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="block text-sm font-medium text-slate-800">
        {label}
        {props.required && <span className="text-rose-600" aria-hidden> *</span>}
      </label>
      <input
        id={fieldId}
        name={name}
        aria-invalid={invalid || undefined}
        aria-describedby={[invalid ? errId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined}
        className={`mt-1.5 block w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 disabled:bg-slate-50 disabled:text-slate-500 ${
          invalid
            ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
            : "border-slate-300 focus:border-emerald-600 focus:ring-emerald-600/20"
        }`}
        {...props}
      />
      {hint && !invalid && (
        <p id={hintId} className="mt-1 text-xs text-slate-500">
          {hint}
        </p>
      )}
      {invalid && (
        <p id={errId} className="mt-1 text-xs font-medium text-rose-600">
          {errors![0]}
        </p>
      )}
    </div>
  );
}

export function SubmitButton({
  children,
  pendingLabel = "Please wait…",
  disabled,
  className = "",
}: {
  children: ReactNode;
  pendingLabel?: string;
  disabled?: boolean;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      aria-disabled={pending || disabled}
      className={`flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {pending ? pendingLabel : children}
    </button>
  );
}

export function FormAlert({ ok, message }: { ok?: boolean; message?: string }) {
  if (!message) return null;
  return (
    <div
      role={ok ? "status" : "alert"}
      className={`rounded-lg border px-3 py-2.5 text-sm ${
        ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800"
      }`}
    >
      {message}
    </div>
  );
}
