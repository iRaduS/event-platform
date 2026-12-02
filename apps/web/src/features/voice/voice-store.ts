import { create } from 'zustand';
import { stopSpeaking } from './speaker';

interface VoiceState {
  /** Off on every visit: Nova speaks only after a person turns her voice on. */
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

export const useVoiceStore = create<VoiceState>()((set) => ({
  enabled: false,
  setEnabled: (enabled) => {
    if (!enabled) stopSpeaking();
    set({ enabled });
  },
}));
