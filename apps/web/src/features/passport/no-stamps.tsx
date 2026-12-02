import { Stamp } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useMessages } from '@/features/i18n/use-messages';
import { EmptyState } from '@/shared/states/empty-state';
import { passportMessages } from './messages';

/** Before the first stamp: what earns it, and the way there. */
export function NoStamps({ onNavigate }: { onNavigate?: () => void }) {
  const m = useMessages(passportMessages).noStamps;
  return (
    <EmptyState icon={Stamp} title={m.title} body={m.body} className="py-6">
      <Button variant="secondary" size="sm" asChild>
        <Link to="/quiz" onClick={onNavigate}>
          {m.cta}
        </Link>
      </Button>
    </EmptyState>
  );
}
