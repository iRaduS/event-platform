import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DependencyBadge } from './dependency-badge';
import { useHealth } from './use-health';

/** Placeholder home until S5 brings the shell, themes and Brățara. */
export function HealthPage() {
  const { data, isError } = useHealth();

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>EPS Next</CardTitle>
          <CardDescription>
            {isError ? 'API unreachable' : 'Skeleton: service status from /api/health'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3" aria-live="polite">
          <DependencyBadge name="db" status={data?.db} />
          <DependencyBadge name="ml" status={data?.ml} />
        </CardContent>
      </Card>
    </main>
  );
}
