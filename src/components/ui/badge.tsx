import * as React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'vacant' | 'occupied' | 'break' | 'maintenance' | 'paid' | 'pending' | 'overdue' | 'outline';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const base = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors';

  const variants = {
    default: 'bg-gray-100 text-gray-800',
    vacant: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    occupied: 'bg-rose-100 text-rose-800 border border-rose-200',
    break: 'bg-amber-100 text-amber-800 border border-amber-200 animate-pulse',
    maintenance: 'bg-slate-200 text-slate-700 border border-slate-300',
    paid: 'bg-green-100 text-green-800 border border-green-200',
    pending: 'bg-blue-100 text-blue-800 border border-blue-200',
    overdue: 'bg-red-100 text-red-800 border border-red-200 font-bold',
    outline: 'text-gray-950 border border-gray-300',
  };

  return <div className={twMerge(clsx(base, variants[variant], className))} {...props} />;
}
