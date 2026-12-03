"use client";

import { useCallback } from "react";
import { useReportWebVitals } from "next/web-vitals";

/** Send anonymous Core Web Vitals samples to the host's application logs. */
export function PerformanceMetrics() {
  const report = useCallback(
    (metric: { name: string; value: number; rating: string }) => {
      if (navigator.doNotTrack === "1") return;

      const sample = {
        name: metric.name,
        value: metric.value,
        rating: metric.rating,
        path: window.location.pathname,
      };
      const body = new Blob([JSON.stringify(sample)], { type: "application/json" });

      if (!navigator.sendBeacon("/api/performance", body)) {
        void fetch("/api/performance", {
          method: "POST",
          body,
          keepalive: true,
        }).catch(() => undefined);
      }
    },
    [],
  );

  useReportWebVitals(report);
  return null;
}
