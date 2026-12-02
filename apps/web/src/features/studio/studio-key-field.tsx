import { useId } from 'react';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { studioMessages } from './messages';
import { STUDIO_CARD, STUDIO_CONTROL } from './studio-styles';

interface StudioKeyFieldProps {
  value: string;
  onChange: (key: string) => void;
  /** The last request carried a key and the API refused it. */
  wrong: boolean;
}

/** Shown only once the API answers that this deployment locks Studio with ORGANIZER_KEY. */
export function StudioKeyField({ value, onChange, wrong }: StudioKeyFieldProps) {
  const m = useMessages(studioMessages);
  const id = useId();

  return (
    <Field data-invalid={wrong || undefined} className={STUDIO_CARD}>
      <FieldLabel htmlFor={id} className="text-[17px] font-bold">
        {m.key.label}
      </FieldLabel>
      <Input
        id={id}
        name="organizer-key"
        type="password"
        autoComplete="off"
        autoFocus
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
        }}
        aria-invalid={wrong || undefined}
        className={cn(STUDIO_CONTROL, 'min-h-12 rounded-full px-4')}
      />
      {wrong ? (
        <FieldError>{m.key.wrong}</FieldError>
      ) : (
        <FieldDescription className="text-fg-2">{m.key.hint}</FieldDescription>
      )}
    </Field>
  );
}
