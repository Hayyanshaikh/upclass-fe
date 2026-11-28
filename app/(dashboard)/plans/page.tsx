import type { Metadata } from "next";
import PlansPage from "@/components/plans/PlansPage";

export const metadata: Metadata = { title: "Plans | UPCLASS" };

export default function PlansRoute() {
  return <PlansPage />;
}