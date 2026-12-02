import { organizerEventCreateRequestSchema } from '@eps/contracts';
import { type ReactNode, useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { AccentPicker } from './accent-picker';
import { studioMessages } from './messages';
import { STUDIO_CARD as CARD, STUDIO_CONTROL as CONTROL } from './studio-styles';
import type { StudioDraft } from './use-studio-draft';

interface StudioFormProps {
  draft: StudioDraft;
  pending: boolean;
  /** Why the last request failed, when it did. */
  failure: string | undefined;
  onSubmit: () => void;
  /** Extra fields above the submit button, such as the organizer key. */
  children?: ReactNode;
}

/** Brief, theme and name. The request is checked against the API contract before it is sent. */
export function StudioForm({ draft, pending, failure, onSubmit, children }: StudioFormProps) {
  const m = useMessages(studioMessages);
  const ids = { brief: useId(), name: useId() };
  const [tried, setTried] = useState(false);
  const check = organizerEventCreateRequestSchema.safeParse(draft.request);
  const issues = new Set(check.error?.issues.map((issue) => issue.path[0]));
  const briefInvalid = tried && issues.has('brief');
  const nameInvalid = tried && issues.has('name');

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (check.success) {
          onSubmit();
          return;
        }
        document.getElementById(issues.has('brief') ? ids.brief : ids.name)?.focus();
      }}
      className="flex min-w-0 flex-[1_1_400px] flex-col gap-4"
    >
      <FieldGroup className={CARD}>
        <Field data-invalid={briefInvalid || undefined}>
          <FieldLabel htmlFor={ids.brief} className="text-[17px] font-bold">
            {m.brief.label}
          </FieldLabel>
          <Textarea
            id={ids.brief}
            name="brief"
            rows={4}
            maxLength={1000}
            value={draft.brief}
            onChange={(e) => {
              draft.setBrief(e.target.value);
            }}
            placeholder={m.brief.placeholder}
            aria-invalid={briefInvalid || undefined}
            className={cn(CONTROL, 'min-h-28 rounded-[14px] px-4 py-3')}
          />
          {briefInvalid ? (
            <FieldError>{m.brief.tooShort}</FieldError>
          ) : (
            <FieldDescription className="text-fg-2">{m.brief.hint}</FieldDescription>
          )}
        </Field>
      </FieldGroup>
      <FieldGroup className={CARD}>
        <h2 className="text-[17px] font-bold">{m.theme.title}</h2>
        <AccentPicker accent={draft.accent} onAccent={draft.setAccent} />
        <Field data-invalid={nameInvalid || undefined}>
          <FieldLabel htmlFor={ids.name} className="text-[13.5px] font-semibold text-fg-2">
            {m.name.label}
          </FieldLabel>
          <Input
            id={ids.name}
            name="event-name"
            autoComplete="off"
            maxLength={60}
            value={draft.name}
            onChange={(e) => {
              draft.setName(e.target.value);
            }}
            placeholder={m.name.placeholder}
            aria-invalid={nameInvalid || undefined}
            className={cn(CONTROL, 'min-h-12 rounded-full px-4')}
          />
          {nameInvalid ? (
            <FieldError>{m.name.invalid}</FieldError>
          ) : (
            <FieldDescription className="text-fg-2">{m.name.hint}</FieldDescription>
          )}
        </Field>
      </FieldGroup>
      {children}
      {failure !== undefined && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {failure}
        </p>
      )}
      <Button type="submit" size="md" className="self-start" disabled={pending}>
        {pending ? m.working : m.submit}
      </Button>
    </form>
  );
}
