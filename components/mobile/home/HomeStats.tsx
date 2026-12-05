"use client";

import MetricTile from "@/components/mobile/ui/MetricTile";
import {
  mobileMetrics,
  platformMetrics,
} from "@/constants/mobile-dashboard";
import { useStorageStore } from "@/stores/storage";
import type { LoginResponseUserDto } from "@/app/api/schemas";

export default function HomeStats() {
  const user = useStorageStore((state) => state.values.user) as
    | LoginResponseUserDto
    | undefined;

  const isPlatformUser = !user?.school?.id;
  const metrics = isPlatformUser ? platformMetrics : mobileMetrics;

  return (
    <section
      aria-label={isPlatformUser ? "Platform overview" : "School overview"}
      className="grid grid-cols-3 gap-2"
    >
      {metrics.map((metric) => (
        <MetricTile key={metric.label} {...metric} />
      ))}
    </section>
  );
}
