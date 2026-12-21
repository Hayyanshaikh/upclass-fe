import type { Metadata } from "next";
import UsersPage from "@/components/users/UsersPage";
import MobileUsers from "@/components/mobile/users/MobileUsers";
import PlatformSwitch from "@/components/shared/PlatformSwitch";

export const metadata: Metadata = { title: "Users | UPCLASS" };

export default function UsersRoute() {
  return <PlatformSwitch desktop={<UsersPage />} mobile={<MobileUsers />} />;
}
