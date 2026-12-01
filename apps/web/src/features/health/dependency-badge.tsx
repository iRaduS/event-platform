import type { DependencyStatus } from '@eps/contracts';
import { Badge } from '@/components/ui/badge';

interface DependencyBadgeProps {
  name: string;
  status: DependencyStatus | undefined;
}

export function DependencyBadge({ name, status }: DependencyBadgeProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="font-mono">{name}</span>
      <Badge variant={status === 'ok' ? 'default' : 'destructive'}>{status ?? '…'}</Badge>
    </div>
  );
}
