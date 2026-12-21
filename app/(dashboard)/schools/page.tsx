import type { Metadata } from "next";
import SchoolsPage from "@/components/schools/SchoolsPage";
import MobileSchools from "@/components/mobile/schools/MobileSchools";
import PlatformSwitch from "@/components/shared/PlatformSwitch";

export const metadata: Metadata = { title: "Schools | UPCLASS" };

export default function SchoolsRoute() {
  return <PlatformSwitch desktop={<SchoolsPage />} mobile={<MobileSchools />} />;
}
