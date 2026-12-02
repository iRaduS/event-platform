import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMessages } from '@/features/i18n/use-messages';
import { earnedCount, usePassport } from '@/features/passport/use-passport';
import type { BrataraTab } from './activity';
import type { Viewport } from './layout';
import { brataraMessages } from './messages';
import { NovaTab } from './nova-tab';
import { PassportTab } from './passport-tab';
import { useBrataraStore } from './store';
import { TicketTab } from './ticket-tab';

const TRIGGER =
  'min-h-11 rounded-full text-sm font-bold text-fg data-active:bg-accent data-active:text-on-accent data-active:hover:text-on-accent group-data-[variant=default]/tabs-list:data-active:shadow-none';

function isTab(value: string): value is BrataraTab {
  return value === 'nova' || value === 'passport' || value === 'ticket';
}

/** The expanded Brățara: Nova, Pașaport, Bilet (same content in the sheet and the panel). */
export function BrataraTabs({ viewport }: { viewport: Viewport }) {
  const m = useMessages(brataraMessages);
  const tab = useBrataraStore((s) => s.tab);
  const setTab = useBrataraStore((s) => s.setTab);
  const close = useBrataraStore((s) => s.close);
  const { data: passport } = usePassport();

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        if (isTab(value)) setTab(value);
      }}
      className="flex min-h-0 flex-1 flex-col gap-0"
    >
      <div className="flex items-center gap-2 border-b border-line py-2 pr-2.5 pl-3">
        <TabsList className="flex-1 gap-1 rounded-full border border-line bg-surface-2 group-data-horizontal/tabs:h-auto">
          <TabsTrigger value="nova" className={TRIGGER}>
            {m.tabs.nova}
          </TabsTrigger>
          <TabsTrigger value="passport" className={TRIGGER}>
            {m.tabs.passport}
            <span className="text-[11px] opacity-80">{earnedCount(passport)}/5</span>
          </TabsTrigger>
          <TabsTrigger value="ticket" className={TRIGGER}>
            {m.tabs.ticket}
          </TabsTrigger>
        </TabsList>
        <Button variant="secondary" size="icon" aria-label={m.close} onClick={close}>
          <X strokeWidth={2.4} />
        </Button>
      </div>
      <TabsContent value="nova" className="flex min-h-0 flex-col">
        <NovaTab />
      </TabsContent>
      <TabsContent value="passport" className="min-h-0 overflow-y-auto overscroll-contain p-[18px]">
        <PassportTab passport={passport} />
      </TabsContent>
      <TabsContent
        value="ticket"
        className="flex min-h-0 flex-col overflow-y-auto overscroll-contain p-[18px]"
      >
        <TicketTab />
      </TabsContent>
      {viewport === 'laptop' && <p className="px-3.5 pb-2.5 text-xs text-fg-3">{m.hotkeyHint}</p>}
    </Tabs>
  );
}
