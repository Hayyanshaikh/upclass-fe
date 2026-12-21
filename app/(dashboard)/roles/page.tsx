import type { Metadata } from "next";
import RolesPage from "@/components/roles/RolesPage";
import MobileRoles from "@/components/mobile/roles/MobileRoles";
import PlatformSwitch from "@/components/shared/PlatformSwitch";

export const metadata: Metadata = { title: "Roles | UPCLASS" };

export default function RolesRoute() {
  return <PlatformSwitch desktop={<RolesPage />} mobile={<MobileRoles />} />;
}
