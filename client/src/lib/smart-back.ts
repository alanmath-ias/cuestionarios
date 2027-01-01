import { useCallback } from "react";
import { useLocation } from "wouter";

const AUTH_OR_ONBOARDING_PREFIXES = [
  "/auth",
  "/login",
  "/welcome",
  "/forgot-password",
  "/reset-password",
];

const MAX_STACK = 40;
let navStack: string[] = [];
let lastNavWasPop = false;
let popResetTimer: ReturnType<typeof setTimeout> | null = null;
let popListenerAttached = false;

function getCurrentFullUrl(): string {
  if (typeof window === "undefined") return "/";
  return window.location.pathname + window.location.search;
}

function isAuthGate(url: string): boolean {
  const path = url.split("?")[0] || "/";
  return AUTH_OR_ONBOARDING_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}

function ensurePopListener() {
  if (typeof window === "undefined" || popListenerAttached) return;
  popListenerAttached = true;
  window.addEventListener("popstate", () => {
    lastNavWasPop = true;
    if (popResetTimer) clearTimeout(popResetTimer);
    popResetTimer = setTimeout(() => {
      lastNavWasPop = false;
      popResetTimer = null;
    }, 0);
    const current = getCurrentFullUrl();
    const existingIdx = navStack.lastIndexOf(current);
    if (existingIdx >= 0) {
      navStack = navStack.slice(0, existingIdx + 1);
    } else {
      navStack = [current];
    }
  });
}

/**
 * Records an in-app route visit so Back buttons can return to the true previous screen
 * without getting stuck on auth gates or looping across external tabs.
 */
export function recordAppRoute(fullUrl?: string): void {
  if (typeof window === "undefined") return;
  ensurePopListener();
  const url = fullUrl || getCurrentFullUrl();
  if (lastNavWasPop) {
    lastNavWasPop = false;
    if (popResetTimer) {
      clearTimeout(popResetTimer);
      popResetTimer = null;
    }
    return;
  }
  const top = navStack[navStack.length - 1];
  if (top === url) return;
  navStack.push(url);
  if (navStack.length > MAX_STACK) {
    navStack = navStack.slice(-MAX_STACK);
  }
}

/**
 * Updates the current top entry of the internal stack after an in-place
 * window.history.replaceState (e.g. changing active tabs via ?tab=...).
 */
export function replaceCurrentAppRoute(fullUrl?: string): void {
  if (typeof window === "undefined") return;
  ensurePopListener();
  const url = fullUrl || getCurrentFullUrl();
  if (navStack.length === 0) {
    navStack.push(url);
  } else {
    navStack[navStack.length - 1] = url;
  }
}

/**
 * Returns a click handler that navigates back to the real previous in-app screen
 * via window.history.back() when safe, otherwise navigates to fallbackPath.
 */
export function useSmartBack(fallbackPath: string): () => void {
  const [, setLocation] = useLocation();

  return useCallback(() => {
    if (typeof window === "undefined") {
      setLocation(fallbackPath);
      return;
    }
    ensurePopListener();
    const current = getCurrentFullUrl();
    const prev = navStack.length >= 2 ? navStack[navStack.length - 2] : null;
    if (prev && prev !== current && !isAuthGate(prev) && window.history.length > 1) {
      window.history.back();
      return;
    }
    setLocation(fallbackPath);
  }, [fallbackPath, setLocation]);
}
