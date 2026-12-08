import type { Metadata } from "next";
import DashboardHome from "@/components/dashboard/DashboardHome";
import MobileHome from "@/components/mobile/home/MobileHome";
import PlatformSwitch from "@/components/shared/PlatformSwitch";

export const metadata: Metadata = {
  title: "Dashboard | UPCLASS",
  description: "School overview, attendance and daily activity.",
};

export default function DashboardPage() {
  return <PlatformSwitch desktop={<DashboardHome />} mobile={<MobileHome />} />;
}
