import type { Metadata } from "next";
import Notifications from "@/components/notifications/Notifications";
import MobileNotifications from "@/components/mobile/notifications/MobileNotifications";
import PlatformSwitch from "@/components/shared/PlatformSwitch";

export const metadata: Metadata = { title: "Notifications | UPCLASS" };

export default function NotificationsPage() {
  return (
    <PlatformSwitch
      desktop={<Notifications />}
      mobile={<MobileNotifications />}
    />
  );
}
