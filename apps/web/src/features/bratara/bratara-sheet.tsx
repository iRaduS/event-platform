import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer';
import { useMessages } from '@/features/i18n/use-messages';
import { BrataraTabs } from './bratara-tabs';
import { returnFocusToBand } from './focus-band';
import { brataraMessages } from './messages';
import { useBrataraStore } from './store';

/** Phone: the expanded Brățara is a bottom sheet over 85% of the screen. */
export function BrataraSheet() {
  const m = useMessages(brataraMessages);
  const expanded = useBrataraStore((s) => s.expanded);
  const open = useBrataraStore((s) => s.open);
  const close = useBrataraStore((s) => s.close);

  return (
    <Drawer
      // Vaul leaves focus behind the modal sheet by default, out of reach of the keyboard.
      autoFocus
      open={expanded}
      onOpenChange={(next) => {
        if (next) open();
        else close();
      }}
    >
      <DrawerContent
        aria-describedby={undefined}
        onCloseAutoFocus={returnFocusToBand}
        className="h-[85dvh] border-line-strong bg-surface text-fg data-[vaul-drawer-direction=bottom]:max-h-none data-[vaul-drawer-direction=bottom]:rounded-t-3xl"
      >
        <DrawerTitle className="sr-only">{m.dialogTitle}</DrawerTitle>
        <BrataraTabs viewport="phone" />
      </DrawerContent>
    </Drawer>
  );
}
