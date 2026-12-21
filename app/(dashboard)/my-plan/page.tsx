import type { Metadata } from "next";
import MyPlanPage from "@/components/subscriptions/MyPlanPage";
import MobileMyPlan from "@/components/mobile/subscriptions/MobileMyPlan";
import PlatformSwitch from "@/components/shared/PlatformSwitch";

export const metadata: Metadata = { title: "My Plan | UPCLASS" };

export default function MyPlanRoute() {
  return (
    <PlatformSwitch desktop={<MyPlanPage />} mobile={<MobileMyPlan />} />
  );
}
