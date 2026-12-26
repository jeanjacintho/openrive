'use client';
// The frame shared by the sign-in and sign-up pages.
import Link from 'next/link';
import { AppIcon } from './AppHeader';

export function AuthCard({
  title,
  subtitle,
  error,
  busy,
  submit,
  action,
  footer,
  children,
}: {
  title: string;
  subtitle: string;
  error?: string | null;
  busy?: boolean;
  submit: (e: React.FormEvent) => void;
  action: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={submit} className="w-90 bg-bg1 border border-line rounded-lg p-6 flex flex-col gap-3">
        <div className="flex items-center gap-2 mb-1">
          <AppIcon size={32} />
          <div>
            <div className="text-base font-semibold">OpenRive</div>
            <div className="text-t2 text-xs">{subtitle}</div>
          </div>
        </div>
        <h1 className="sr-only">{title}</h1>

        {children}

        {error && (
          <div role="alert" className="text-danger-text text-xs">
            {error}
          </div>
        )}

        <button className="btn btn-primary h-10 justify-center mt-1" disabled={busy}>
          {busy ? 'Working…' : action}
        </button>

        {footer && <div className="text-t3 text-xs leading-snug">{footer}</div>}
      </form>
    </div>
  );
}

export function AuthField({
  label,
  hint,
  ...input
}: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1">
      <span className="label">{label}</span>
      <input className="field h-10" {...input} />
      {hint && <span className="text-t3 text-2xs">{hint}</span>}
    </label>
  );
}

export const AuthLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="text-editor-accent hover:underline">
    {children}
  </Link>
);
