import type { Theme } from '@eps/contracts';

/** A screen's theme: the event's, else its organizer's, else the platform theme. */
export class ThemeResolver {
  constructor(private readonly platform: Theme) {}

  resolve(eventTheme: Theme | null, organizerTheme: Theme | null): Theme {
    return eventTheme ?? organizerTheme ?? this.platform;
  }
}
