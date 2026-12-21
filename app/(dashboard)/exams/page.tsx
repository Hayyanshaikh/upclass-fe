import type { Metadata } from "next";
import PlatformSwitch from "@/components/shared/PlatformSwitch";
import Exams from "@/components/exams/Exams";
import MobileExams from "@/components/mobile/exams/MobileExams";

export const metadata: Metadata = { title: "Exams & Results | UPCLASS" };

export default function ExamsPage() {
  return <PlatformSwitch desktop={<Exams />} mobile={<MobileExams />} />;
}
