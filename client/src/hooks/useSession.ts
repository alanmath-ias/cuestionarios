import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';

interface SessionData {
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
}

export function useSession() {
  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useLocation();

  useEffect(() => {
    const checkSession = async () => {
      try {
        const response = await fetch('/api/auth/me');

        if (response.ok) {
          const userData = await response.json();
          const isUserPremium =
            userData.role === 'admin' ||
            userData.role === 'teacher' ||
            userData.subscriptionStatus === 'active';

          setSession({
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
            isPremium: isUserPremium,
          });
        } else {
          setSession(null);
        }
      } catch (error) {
        console.error("Error verificando sesión:", error);
        setSession(null);
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, [location]);

  return { session, loading };
}