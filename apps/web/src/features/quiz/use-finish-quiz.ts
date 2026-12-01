import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { useLocale } from '@/features/i18n/locale-store';
import { recoQuery, useSaveProfile } from '@/features/profile/profile-api';
import { useProfileStore } from '@/features/profile/profile-store';
import { markLastTap } from '@/features/universe/latency';

/**
 * Last tap of the quiz: start the recommendation request before the route changes, so the
 * universe page finds it in flight, and save the profile alongside.
 */
export function useFinishQuiz(): () => void {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const saveProfile = useSaveProfile();
  const locale = useLocale();

  return () => {
    markLastTap();
    const { answers, liked, disliked } = useProfileStore.getState();
    const profile = { answers, liked, disliked };
    // Started now, read by the universe page; a failure shows there, so it is ignored here.
    queryClient.query(recoQuery(profile, locale)).catch(() => undefined);
    saveProfile.mutate(profile);
    void navigate('/universe');
  };
}
