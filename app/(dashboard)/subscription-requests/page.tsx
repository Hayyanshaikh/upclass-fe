import type { Metadata } from "next";
import SubscriptionRequestsPage from "@/components/subscriptions/SubscriptionRequestsPage";

export const metadata: Metadata = { title: "Subscription requests | UPCLASS" };

export default function SubscriptionRequestsRoute() {
  return <SubscriptionRequestsPage />;
}