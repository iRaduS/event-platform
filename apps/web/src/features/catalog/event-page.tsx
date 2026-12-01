import { useParams } from 'react-router';
import { PlaceholderPage } from '@/app/placeholder-page';
import { useScreenTheme } from '@/features/theme/theme-store';
import { useEvent } from './use-events';

/** S11 builds the event page; until then it already wears the event's own theme. */
export function EventPage() {
  const { id = '' } = useParams();
  const { data: event } = useEvent(id);
  useScreenTheme(event?.theme);
  return <PlaceholderPage screen="event" title={event?.name} />;
}
