import { defineMessages } from '@/features/i18n/define-messages';

export const voiceMessages = defineMessages(
  {
    toggle: 'Vocea lui Nova',
    toggleHint: 'Citește răspunsurile cu voce',
    mic: 'Vorbește cu Nova',
    micStop: 'Oprește ascultarea',
    listening: { line1: 'Te ascult…', line2: 'vorbește liber' },
    micError: {
      denied: 'Microfonul nu are permisiune. Poți scrie întrebarea.',
      noSpeech: 'N-am auzit nimic. Mai încearcă sau scrie întrebarea.',
      failed: 'Microfonul nu merge acum. Poți scrie întrebarea.',
    },
  },
  {
    toggle: "Nova's voice",
    toggleHint: 'Reads her answers aloud',
    mic: 'Talk to Nova',
    micStop: 'Stop listening',
    listening: { line1: 'Listening…', line2: 'speak freely' },
    micError: {
      denied: 'The microphone has no permission. You can type your question.',
      noSpeech: 'I heard nothing. Try again or type your question.',
      failed: 'The microphone is not working right now. You can type your question.',
    },
  },
);
