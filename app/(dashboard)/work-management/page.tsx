import type { Metadata } from "next";
import PlatformSwitch from "@/components/shared/PlatformSwitch";
import WorkManagement from "@/components/work-management/WorkManagement";
import MobileWorkManagement from "@/components/mobile/work-management/MobileWorkManagement";

export const metadata: Metadata = { title: "Work Management | UPCLASS" };

export default function WorkManagementPage() {
  return (
    <PlatformSwitch
      desktop={<WorkManagement />}
      mobile={<MobileWorkManagement />}
    />
  );
}
