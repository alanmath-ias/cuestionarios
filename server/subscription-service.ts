import { and, eq, gt, isNotNull, lt } from "drizzle-orm";
import { db } from "./db.js";
import { users, User } from "../shared/schema.js";
import { isSubscriptionExpired } from "../shared/subscription-utils.js";
import { expireOverdueSchoolsAndTeachers } from "./teacher-service.js";

let expiryInterval: ReturnType<typeof setInterval> | null = null;

/**
 * Downgrades all active subscriptions whose subscription_end_date has passed.
 * Lifetime/unlimited plans (null or year <= 2000) are untouched.
 */
export async function expireOverdueSubscriptions(): Promise<number> {
  try {
    const now = new Date();
    const minValidDate = new Date("2000-01-01T00:00:00.000Z");

    const updated = await db
      .update(users)
      .set({
        subscriptionStatus: "free",
        subscriptionPlan: null,
        subscriptionEndDate: null,
      })
      .where(
        and(
          eq(users.subscriptionStatus, "active"),
          isNotNull(users.subscriptionEndDate),
          gt(users.subscriptionEndDate, minValidDate.toISOString()),
          lt(users.subscriptionEndDate, now.toISOString())
        )
      )
      .returning({ id: users.id, username: users.username });

    if (updated.length > 0) {
      console.log(
        `[Subscriptions] Downgraded ${updated.length} expired subscription(s):`,
        updated.map((u) => `${u.username} (#${u.id})`).join(", ")
      );
    }

    await expireOverdueSchoolsAndTeachers();

    return updated.length;
  } catch (err) {
    console.error("[Subscriptions] Failed to expire overdue subscriptions:", err);
    return 0;
  }
}

/**
 * Lazily checks and downgrades a single user if their subscription just expired
 * between scheduled sweeps.
 */
export async function ensureFreshSubscriptionStatus<T extends User>(user: T): Promise<T> {
  if (!isSubscriptionExpired(user.subscriptionStatus, user.subscriptionEndDate)) {
    return user;
  }

  try {
    await db
      .update(users)
      .set({
        subscriptionStatus: "free",
        subscriptionPlan: null,
        subscriptionEndDate: null,
      })
      .where(eq(users.id, user.id));
    console.log(`[Subscriptions] Lazily expired subscription for user ${user.username} (#${user.id}).`);
  } catch (err) {
    console.error(`[Subscriptions] Error lazily expiring user #${user.id}:`, err);
  }

  return {
    ...user,
    subscriptionStatus: "free",
    subscriptionPlan: null,
    subscriptionEndDate: null,
  };
}

/**
 * Runs one expiration sweep at boot and repeats every 6 hours.
 */
export function startSubscriptionExpiryScheduler(): void {
  if (expiryInterval) return;

  void expireOverdueSubscriptions();

  const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
  expiryInterval = setInterval(() => {
    void expireOverdueSubscriptions();
  }, SIX_HOURS_MS);

  if (typeof expiryInterval.unref === "function") {
    expiryInterval.unref();
  }

  console.log("[Subscriptions] Expiry scheduler started (every 6h).");
}
