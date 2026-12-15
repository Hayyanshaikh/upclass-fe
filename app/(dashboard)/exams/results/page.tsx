import type { Metadata } from "next";
import { Suspense } from "react";
import PlatformSwitch from "@/components/shared/PlatformSwitch";
import Results from "@/components/exams/Results";
import MobileResults from "@/components/mobile/exams/MobileResults";

export const metadata: Metadata = { title: "Results | UPCLASS" };

export default function ResultsPage() {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-gray">Loading results…</p>}>
      <PlatformSwitch desktop={<Results />} mobile={<MobileResults />} />
    </Suspense>
  );
}
