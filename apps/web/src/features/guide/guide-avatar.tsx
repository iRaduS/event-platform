import type { GuideAvatar as GuideAvatarKind } from '@eps/contracts';
import { useActiveTheme } from '@/features/theme/active-theme';
import { Astronaut } from './astronaut';
import type { GuideState } from './guide-motion';
import { Orb } from './orb';

interface GuideAvatarProps {
  state: GuideState;
  size: number;
  /** Visor tint, usually the level colour. Only the astronaut uses it. */
  visor?: string;
  /** Defaults to the active theme's `guide.avatar`: the astronaut is Nibiru's only. */
  kind?: GuideAvatarKind;
  /** Freezes the animation, e.g. in the accessible mode. */
  still?: boolean;
  /** Accessible name; without it the avatar is decorative. */
  label?: string;
}

/** Nova's face, in five states, as a theme slot (design: Nova.dc.html, nova-render.js). */
export function GuideAvatar({
  state,
  size,
  visor = 'var(--lvl-1)',
  kind,
  still = false,
  label,
}: GuideAvatarProps) {
  const theme = useActiveTheme();
  const avatar = kind ?? theme.guide.avatar;
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="block shrink-0 overflow-visible"
    >
      {avatar === 'astronaut' ? (
        <Astronaut state={state} visor={visor} still={still} />
      ) : (
        <Orb state={state} still={still} />
      )}
    </svg>
  );
}
