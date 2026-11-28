import type { Metadata } from "next";
import MyPlanPage from "@/components/subscriptions/MyPlanPage";

export const metadata: Metadata = { title: "My Plan | UPCLASS" };

export default function MyPlanRoute() {
  return <MyPlanPage />;
}