import type { Metadata } from "next";
import PlanForm from "@/components/forms/PlanForm";

export const metadata: Metadata = { title: "Add plan | UPCLASS" };

export default function AddPlanPage() {
  return <PlanForm />;
}