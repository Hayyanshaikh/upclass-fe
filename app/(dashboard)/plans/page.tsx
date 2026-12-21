import type { Metadata } from "next";
import PlansPage from "@/components/plans/PlansPage";
import MobilePlans from "@/components/mobile/plans/MobilePlans";
import PlatformSwitch from "@/components/shared/PlatformSwitch";

export const metadata: Metadata = { title: "Plans | UPCLASS" };

export default function PlansRoute() {
  return <PlatformSwitch desktop={<PlansPage />} mobile={<MobilePlans />} />;
}
