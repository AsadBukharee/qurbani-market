/**
 * useInboxBadge — polls chat.rooms() and returns the total unread
 * message count across all conversations. Refreshes every 15 seconds
 * while authenticated and also on app foreground resume.
 */
import { useEffect, useRef, useState } from "react";
import { AppState, AppStateStatus } from "react-native";
import { chat as chatApi, isApiEnabled } from "@/lib/api";
import { useApp } from "@/contexts/AppContext";

const POLL_INTERVAL_MS = 15_000;

function sumUnread(rooms: any[]): number {
  return rooms.reduce((acc: number, r: any) => acc + (r.unread_count ?? 0), 0);
}

export function useInboxBadge(): number {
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
      const data = await chatApi.rooms();
      const list: any[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
        ? data.results
        : [];
      setCount(sumUnread(list));
    } catch {
      // Non-fatal — keep previous count
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setCount(0);
      return;
    }

    fetch();
    timerRef.current = setInterval(fetch, POLL_INTERVAL_MS);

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
