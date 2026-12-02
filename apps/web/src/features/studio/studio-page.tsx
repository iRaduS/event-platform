import { Skeleton } from '@/components/ui/skeleton';
import { useMessages } from '@/features/i18n/use-messages';
import { errorCodeOf } from '@/shared/api/client';
import { useScreenTheme } from '@/features/theme/theme-store';
import { BUILTIN_THEMES } from '@/features/theme/builtin-themes';
import { studioMessages } from './messages';
import { useOrganizerKey } from './organizer-key';
import { StudioForm } from './studio-form';
import { StudioKeyField } from './studio-key-field';
import { StudioPreview } from './studio-preview';
import { StudioResult } from './studio-result';
import { useCreateEvent } from './use-create-event';
import { useStudioDraft } from './use-studio-draft';

/**
 * `/studio`: the organizer describes an event and picks an accent; the page and the Brățara wear
 * the theme while it is built (registered through the CSSOM), then the API generates the event.
 */
export default function StudioPage() {
  const m = useMessages(studioMessages);
  const draft = useStudioDraft();
  const create = useCreateEvent();
  const organizerKey = useOrganizerKey();
  useScreenTheme(draft.theme);
  const code = errorCodeOf(create.error);
  const keyRequired = code === 'unauthorized';
  // Once typed (or kept from earlier in this tab), the key stays in view, also while a retry runs.
  const showKey = keyRequired || organizerKey.key !== '';
  const failure =
    !create.isError || keyRequired ? undefined : code === 'limit_reached' ? m.full : m.failed;

  return (
    <section className="mx-auto flex w-full max-w-[1360px] flex-col gap-6 px-5 pt-5 pb-14 md:px-12">
      <div className="flex flex-col gap-2">
        <span className="eyebrow">{m.eyebrow(BUILTIN_THEMES.platform.name)}</span>
        <h1 className="type-display type-h1">{m.title}</h1>
        <p className="max-w-[60ch] text-base leading-normal text-fg-2">{m.intro}</p>
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <StudioForm
          draft={draft}
          pending={create.isPending}
          failure={failure}
          onSubmit={() => {
            const key = organizerKey.key.trim();
            create.mutate(
              { body: draft.request, organizerKey: key },
              {
                onSuccess: () => {
                  organizerKey.remember(key);
                },
              },
            );
          }}
        >
          {showKey && (
            <StudioKeyField
              value={organizerKey.key}
              onChange={organizerKey.setKey}
              wrong={keyRequired && create.variables?.organizerKey !== ''}
            />
          )}
        </StudioForm>
        <StudioPreview name={draft.displayName} />
      </div>
      {create.isPending && (
        <div aria-busy="true" aria-label={m.working} className="flex flex-col gap-2">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
      )}
      {create.data && <StudioResult result={create.data} />}
    </section>
  );
}
