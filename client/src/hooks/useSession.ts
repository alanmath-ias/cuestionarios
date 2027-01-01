import { useQuery } from '@tanstack/react-query';
import { isUserPremium } from '@shared/subscription-utils';

export interface SessionData {
  userId?: number;
  role?: string;
  username?: string;
  hintCredits?: number;
  tourStatus?: Record<string, boolean>;
  canReport?: boolean;
  canCreateAiQuizzes?: boolean;
  isImpersonating?: boolean;
  subscriptionStatus?: string;
  subscriptionPlan?: string;
  subscriptionEndDate?: string | null;
  isPremium?: boolean;
  effectivePremium?: boolean;
  premiumSource?: string | null;
  premiumSponsorName?: string | null;
  teacherProfile?: any;
}

export function useSession() {
  const { data: session = null, isLoading: loading } = useQuery<SessionData | null>({
    queryKey: ['/api/auth/me'],
    queryFn: async () => {
      try {
        const response = await fetch('/api/auth/me', { credentials: 'include' });
        if (!response.ok) return null;
        const userData = await response.json();
        const isUserPremiumFlag = Boolean(
          userData.isPremium ?? userData.effectivePremium ?? isUserPremium(userData)
        );
        return {
          userId: userData.id,
          role: userData.role,
          username: userData.username,
          hintCredits: userData.hintCredits,
          tourStatus: userData.tourStatus,
          canReport: userData.canReport,
          canCreateAiQuizzes: Boolean(userData.canCreateAiQuizzes),
          isImpersonating: userData.isImpersonating,
          subscriptionStatus: userData.subscriptionStatus,
          subscriptionPlan: userData.subscriptionPlan,
          subscriptionEndDate: userData.subscriptionEndDate,
          isPremium: isUserPremiumFlag,
          effectivePremium: isUserPremiumFlag,
          premiumSource: userData.premiumSource || null,
          premiumSponsorName: userData.premiumSponsorName || null,
          teacherProfile: userData.teacherProfile || null,
        };
      } catch (error) {
        console.error('Error verificando sesión:', error);
        return null;
      }
    },
    staleTime: 60 * 1000,
    retry: false,
  });

  return { session, loading };
}
