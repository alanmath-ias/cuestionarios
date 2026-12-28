import { db } from "./db.js";
import {
  parents,
  users,
  studentProgress,
  quizzes,
  chiquiHistory,
  trainingHistory,
} from "../shared/schema.js";
import { and, eq, gte, isNotNull, lt, or, isNull } from "drizzle-orm";
import { storage } from "./storage.js";
import { sendWeeklyParentReportEmail, type WeeklyParentReportData } from "./email-utils.js";

function formatShortPeriod(from: Date, to: Date): string {
  const fmtDay = new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    day: "numeric",
  });
  const fmtDayMonth = new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    day: "numeric",
    month: "short",
  });
  const sameMonth =
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", month: "2-digit" }).format(from) ===
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", month: "2-digit" }).format(to);
  return sameMonth
    ? `${fmtDay.format(from)} – ${fmtDayMonth.format(to)}`
    : `${fmtDayMonth.format(from)} – ${fmtDayMonth.format(to)}`;
}

export async function buildWeeklyStudentReport(
  childId: number,
  parentName: string
): Promise<WeeklyParentReportData | null> {
  const [child] = await db
    .select({ id: users.id, name: users.name, username: users.username })
    .from(users)
    .where(eq(users.id, childId))
    .limit(1);

  if (!child) return null;

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const sevenDaysAgoStr = sevenDaysAgo.toISOString();

  // 1. Completed normal quizzes in last 7 days
  const quizRows = await db
    .select({
      score: studentProgress.score,
      timeSpent: studentProgress.timeSpent,
      quizTitle: quizzes.title,
    })
    .from(studentProgress)
    .innerJoin(quizzes, eq(studentProgress.quizId, quizzes.id))
    .where(
      and(
        eq(studentProgress.userId, childId),
        eq(studentProgress.status, "completed"),
        gte(studentProgress.completedAt, sevenDaysAgoStr)
      )
    );

  // 2. ChiquiTest (Repasito Diario) in last 7 days
  const chiquiRows = await db
    .select({ score: chiquiHistory.score })
    .from(chiquiHistory)
    .where(and(eq(chiquiHistory.userId, childId), gte(chiquiHistory.date, sevenDaysAgo)));

  // 3. Training sessions in last 7 days
  const trainingRows = await db
    .select({ score: trainingHistory.score })
    .from(trainingHistory)
    .where(and(eq(trainingHistory.userId, childId), gte(trainingHistory.completedAt, sevenDaysAgo)));

  // 4. Global streak
  const streak = await storage.getGlobalStreak(childId);

  const totalActivities = quizRows.length + chiquiRows.length + trainingRows.length;
  const totalSeconds =
    quizRows.reduce((sum, r) => sum + (Number(r.timeSpent) || 0), 0) +
    chiquiRows.length * 240 +
    trainingRows.length * 360;
  const studyMinutes = Math.round(totalSeconds / 60);

  const allScores = [
    ...quizRows.map((r) => Number(r.score)),
    ...chiquiRows.map((r) => (Number(r.score) <= 5 ? Number(r.score) * 2 : Number(r.score))),
    ...trainingRows.map((r) => Number(r.score)),
  ].filter((s) => !isNaN(s) && s >= 0 && s <= 10);

  const averageScore =
    allScores.length > 0
      ? Number((allScores.reduce((a, b) => a + b, 0) / allScores.length).toFixed(1))
      : null;

  const scoredQuizzes = quizRows
    .filter((r) => r.score !== null && !isNaN(Number(r.score)))
    .map((r) => ({ title: r.quizTitle, score: Number(r.score) }));

  const strongTopics = scoredQuizzes
    .filter((q) => q.score >= 8)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const weakTopics = scoredQuizzes
    .filter((q) => q.score < 7)
    .sort((a, b) => a.score - b.score)
    .slice(0, 2);

  const baseUrl = process.env.PUBLIC_APP_URL || process.env.FRONTEND_URL || "https://app.alanmath.com";

  return {
    parentName,
    studentName: child.name || child.username,
    periodLabel: formatShortPeriod(sevenDaysAgo, now),
    hasActivity: totalActivities > 0,
    quizzesCompleted: totalActivities,
    studyMinutes: Math.max(studyMinutes, totalActivities > 0 ? 5 : 0),
    streakDays: streak.current,
    averageScore,
    strongTopics,
    weakTopics,
    dashboardUrl: `${baseUrl.replace(/\/$/, "")}/parent-dashboard`,
  };
}

export async function dispatchDueWeeklyReports(): Promise<{ sent: number; skipped: number }> {
  const sixDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);

  const dueParents = await db
    .select({
      parentRecordId: parents.id,
      parentName: parents.name,
      childId: parents.childId,
      parentEmail: users.email,
    })
    .from(parents)
    .innerJoin(users, eq(parents.userId, users.id))
    .where(
      and(
        eq(parents.weeklyReportEnabled, true),
        isNotNull(parents.childId),
        or(isNull(parents.lastWeeklyReportAt), lt(parents.lastWeeklyReportAt, sixDaysAgo))
      )
    );

  let sent = 0;
  let skipped = 0;

  for (const row of dueParents) {
    if (!row.childId || row.childId <= 0 || !row.parentEmail) {
      skipped++;
      continue;
    }

    const report = await buildWeeklyStudentReport(row.childId, row.parentName || "Padre/Madre");
    if (!report) {
      skipped++;
      continue;
    }

    const ok = await sendWeeklyParentReportEmail(row.parentEmail, report);
    if (ok) {
      await db
        .update(parents)
        .set({ lastWeeklyReportAt: new Date() })
        .where(eq(parents.id, row.parentRecordId));
      sent++;
    } else {
      skipped++;
    }
  }

  console.log(`📊 Weekly parent report dispatch finished: sent=${sent}, skipped=${skipped}`);
  return { sent, skipped };
}

function getBogotaWeekdayAndHour(date = new Date()): { weekday: string; hour: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bogota",
    weekday: "short",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const weekday = parts.find((p) => p.type === "weekday")?.value || "";
  const hourStr = parts.find((p) => p.type === "hour")?.value || "0";
  return { weekday, hour: parseInt(hourStr, 10) % 24 };
}

let schedulerStarted = false;

export function startWeeklyReportScheduler() {
  if (schedulerStarted) return;
  schedulerStarted = true;

  const checkAndDispatch = async () => {
    try {
      const { weekday, hour } = getBogotaWeekdayAndHour();
      // Dispatch every Sunday from 18:00 America/Bogota onwards (lastWeeklyReportAt prevents duplicates)
      if (weekday === "Sun" && hour >= 18) {
        console.log("🕕 [WeeklyReportScheduler] Sunday >= 18:00 COT — checking due parent reports...");
        await dispatchDueWeeklyReports();
      }
    } catch (err) {
      console.error("❌ [WeeklyReportScheduler] Error during check:", err);
    }
  };

  // Initial check 60s after boot, then every hour
  setTimeout(checkAndDispatch, 60_000);
  setInterval(checkAndDispatch, 60 * 60 * 1000);
  console.log("📅 [WeeklyReportScheduler] Active (Sundays 18:00 America/Bogota)");
}
