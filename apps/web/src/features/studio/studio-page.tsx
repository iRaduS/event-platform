import { Skeleton } from '@/components/ui/skeleton';
import { useMessages } from '@/features/i18n/use-messages';
import { useScreenTheme } from '@/features/theme/theme-store';
import { BUILTIN_THEMES } from '@/features/theme/builtin-themes';
import { studioMessages } from './messages';
import { StudioForm } from './studio-form';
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
  useScreenTheme(draft.theme);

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
          failed={create.isError}
          onSubmit={() => {
            create.mutate(draft.request);
          }}
        />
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
