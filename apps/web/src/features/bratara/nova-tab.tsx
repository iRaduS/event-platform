import { NovaChat } from '@/features/nova/nova-chat';
import { useBrataraStore } from './store';

/** Nova's tab: the chat, with her avatar in the state the band shows. */
export function NovaTab() {
  const nova = useBrataraStore((s) => s.activities.find((a) => a.kind === 'nova'));
  return <NovaChat avatarState={nova?.avatarState ?? 'idle'} />;
}
