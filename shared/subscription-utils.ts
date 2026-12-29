export interface SubscriptionFields {
  role?: string | null;
  subscriptionStatus?: string | null;
  subscriptionEndDate?: string | Date | null;
}

/**
 * Returns true ONLY when a subscription is marked 'active' AND has a real
 * expiration timestamp (year > 2000) that is already in the past.
 * Lifetime / unlimited plans (null or year <= 2000) never expire.
 */
export function isSubscriptionExpired(
  subscriptionStatus?: string | null,
  subscriptionEndDate?: string | Date | null,
  now: Date = new Date()
): boolean {
  if (subscriptionStatus !== "active") return false;
  if (!subscriptionEndDate) return false;

  const end = subscriptionEndDate instanceof Date
    ? subscriptionEndDate
    : new Date(subscriptionEndDate);

  if (Number.isNaN(end.getTime())) return false;
  if (end.getFullYear() <= 2000) return false;

  return end.getTime() < now.getTime();
}

export function hasActiveSubscription(
  user?: SubscriptionFields | null,
  now: Date = new Date()
): boolean {
  if (!user || user.subscriptionStatus !== "active") return false;
  return !isSubscriptionExpired(user.subscriptionStatus, user.subscriptionEndDate, now);
}

export function isUserPremium(
  user?: SubscriptionFields | null,
  now: Date = new Date()
): boolean {
  if (!user) return false;
  if (user.role === "admin" || user.role === "teacher") return true;
  return hasActiveSubscription(user, now);
}
