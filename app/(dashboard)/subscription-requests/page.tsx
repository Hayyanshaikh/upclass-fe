import type { Metadata } from "next";
import SubscriptionRequestsPage from "@/components/subscriptions/SubscriptionRequestsPage";
import MobileSubscriptionRequests from "@/components/mobile/subscriptions/MobileSubscriptionRequests";
import PlatformSwitch from "@/components/shared/PlatformSwitch";

export const metadata: Metadata = { title: "Subscription requests | UPCLASS" };

export default function SubscriptionRequestsRoute() {
  return (
    <PlatformSwitch
      desktop={<SubscriptionRequestsPage />}
      mobile={<MobileSubscriptionRequests />}
    />
  );
}
