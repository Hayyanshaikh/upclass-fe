import type { Metadata } from "next";
import { Suspense } from "react";
import EditPlanForm from "@/components/forms/EditPlanForm";

export const metadata: Metadata = { title: "Edit plan | UPCLASS" };

export default function EditPlanRoute() {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm text-gray">
          Loading plan details...
        </p>
      }
    >
      <EditPlanForm />
    </Suspense>
  );
}