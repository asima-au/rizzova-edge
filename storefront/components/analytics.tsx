"use client";

import { useEffect } from "react";
import { startAnalytics } from "@/lib/analytics";

/** Starts Google Analytics on the live store. The tag itself follows in-app page changes. */
export function Analytics() {
  useEffect(() => {
    startAnalytics();
  }, []);
  return null;
}
