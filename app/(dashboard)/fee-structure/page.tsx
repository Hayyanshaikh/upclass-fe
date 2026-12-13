import type { Metadata } from "next";
import PlatformSwitch from "@/components/shared/PlatformSwitch";
import FeeStructure from "@/components/fees/FeeStructure";
import MobileFeeStructure from "@/components/mobile/fees/MobileFeeStructure";

export const metadata: Metadata = { title: "Fee structure | UPCLASS" };

export default function FeeStructurePage() {
  return (
    <PlatformSwitch
      desktop={<FeeStructure />}
      mobile={<MobileFeeStructure />}
    />
  );
}
