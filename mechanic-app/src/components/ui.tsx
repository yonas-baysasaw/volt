import { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import clsx from 'clsx';

export function Button({
  children,
  variant = 'primary',
  isLoading,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary'; isLoading?: boolean }) {
  return (
    <button
      className={clsx(variant === 'primary' ? 'btn-primary' : 'btn-secondary', className)}
      disabled={isLoading || rest.disabled}
      {...rest}
    >
      {isLoading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

export function Input({ label, error, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  return (
    <label className="block">
      {label && <span className="block text-sm font-medium mb-1.5 text-slate-600 dark:text-slate-300">{label}</span>}
      <input className={clsx('input-field', className)} {...rest} />
      {error && <span className="block text-xs text-signal-red mt-1">{error}</span>}
    </label>
  );
}

export function Card({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div className={clsx('glass-card p-5', onClick && 'cursor-pointer', className)} onClick={onClick}>
      {children}
    </div>
  );
}

export function Badge({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'success' | 'warning' | 'danger' }) {
  const tones = {
    default: 'bg-volt/10 text-volt',
    success: 'bg-charge/10 text-charge-600',
    warning: 'bg-signal-amber/10 text-signal-amber',
    danger: 'bg-signal-red/10 text-signal-red',
  };
  return <span className={clsx('inline-flex px-2.5 py-1 rounded-full text-xs font-semibold', tones[tone])}>{children}</span>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse bg-circuit/5 dark:bg-porcelain/10 rounded-2xl', className)} />;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="text-center py-16 px-6">
      <p className="font-display font-semibold text-lg mb-1">{title}</p>
      <p className="text-sm text-slate-500 mb-5">{body}</p>
      {action}
    </div>
  );
}
