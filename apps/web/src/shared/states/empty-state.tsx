import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  body: string;
  /** The way forward, e.g. a link button. */
  children?: ReactNode;
  className?: string;
}

/** Nothing to show yet: what that means and where to go next. */
export function EmptyState({ icon: Icon, title, body, children, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-[18px] border border-dashed border-line-strong px-4 py-8 text-center',
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-9 text-fg-2" strokeWidth={1.6} />
      <span className="text-[17px] font-bold">{title}</span>
      <span className="max-w-[36ch] text-sm leading-[1.45] text-fg-2">{body}</span>
      {children}
    </div>
  );
}
