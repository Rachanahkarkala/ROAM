"use client";
import { useEffect } from "react";
import { useApi } from "@/lib/api";
import { useStore } from "@/lib/store";

// The plan is persisted in localStorage so a refresh or a login redirect doesn't lose it. Guests get a clean
// slate on every fresh visit (a new browser session), so one visit's route never leaks into the next.
// Logged-in users keep their plan and can clear it themselves with the reset buttons.
const KEY = "roam-visit";

export default function SessionReset() {
  const me = useApi<{ name: string } | null>("/auth/me");
  const resetPlan = useStore((s) => s.resetPlan);
  useEffect(() => {
    if (!me.isSuccess) return;                       // wait until we actually know whether someone is logged in
    try {
      if (!me.data && !sessionStorage.getItem(KEY)) resetPlan();
      sessionStorage.setItem(KEY, "1");
    } catch { /* storage blocked: nothing to reset against */ }
  }, [me.isSuccess, me.data, resetPlan]);
  return null;
}
