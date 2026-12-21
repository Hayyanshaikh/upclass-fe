import type { Metadata } from "next";
import ProfilePage from "@/components/profile/ProfilePage";
import MobileProfile from "@/components/mobile/profile/MobileProfile";
import PlatformSwitch from "@/components/shared/PlatformSwitch";

export const metadata: Metadata = { title: "Profile | UPCLASS" };

export default function ProfileRoute() {
  return (
    <PlatformSwitch desktop={<ProfilePage />} mobile={<MobileProfile />} />
  );
}
