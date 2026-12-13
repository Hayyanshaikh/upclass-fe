import type { Metadata } from "next";
import PlatformSwitch from "@/components/shared/PlatformSwitch";
import Fees from "@/components/fees/Fees";
import MobileFees from "@/components/mobile/fees/MobileFees";

export const metadata: Metadata = { title: "Fees | UPCLASS" };

export default function FeesPage() {
  return <PlatformSwitch desktop={<Fees />} mobile={<MobileFees />} />;
}
