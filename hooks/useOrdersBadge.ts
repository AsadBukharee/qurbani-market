/**
 * useOrdersBadge — polls the orders API and returns the count of
 * pending/confirmed orders that still have delivery action available
 * (within the 24-hour window). Refreshes every 30 seconds while
 * the user is authenticated.
 */
import { useEffect, useRef, useState } from "react";
import { AppState, AppStateStatus } from "react-native";
import { orders as ordersApi, isApiEnabled } from "@/lib/api";
import { useApp } from "@/contexts/AppContext";

const POLL_INTERVAL_MS = 30_000;

function countActionable(list: Awaited<ReturnType<typeof ordersApi.list>>): number {
  const now = Date.now();
  return list.filter((o) => {
    if (o.status !== "pending" && o.status !== "confirmed") return false;
    const deadline = new Date(o.created_at).getTime() + 24 * 60 * 60 * 1000;
    return deadline > now;
  }).length;
}

export function useOrdersBadge(): number {
  const { isAuthenticated } = useApp();
  const [count, setCount] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  const fetch = async () => {
    if (!isApiEnabled() || !isAuthenticated) {
      setCount(0);
      return;
    }
    try {
      const data = await ordersApi.list();
      setCount(countActionable(data));
    } catch {
      // Non-fatal — keep previous count
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setCount(0);
      return;
    }

    // Immediate fetch on mount / auth change
    fetch();

    // Periodic polling
    timerRef.current = setInterval(fetch, POLL_INTERVAL_MS);

    // Also refetch when app comes back to foreground
    const sub = AppState.addEventListener("change", (state: AppStateStatus) => {
      if (appStateRef.current.match(/inactive|background/) && state === "active") {
        fetch();
      }
      appStateRef.current = state;
    });

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      sub.remove();
    };
  }, [isAuthenticated]);

  return count;
}
