import type { Metadata } from "next";
import { Suspense } from "react";
import PlatformSwitch from "@/components/shared/PlatformSwitch";
import MarksEntry from "@/components/exams/MarksEntry";
import MobileMarksEntry from "@/components/mobile/exams/MobileMarksEntry";

export const metadata: Metadata = { title: "Marks entry | UPCLASS" };

export default function MarksEntryPage() {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-gray">Loading marks entry…</p>}>
      <PlatformSwitch desktop={<MarksEntry />} mobile={<MobileMarksEntry />} />
    </Suspense>
  );
}
