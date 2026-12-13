import type { Metadata } from "next";
import { Suspense } from "react";
import EditFeeStructureForm from "@/components/forms/EditFeeStructureForm";

export const metadata: Metadata = { title: "Edit fee structure | UPCLASS" };

export default function EditFeeStructurePage() {
  return (
    <div>
      <Suspense
        fallback={
          <p role="status" className="text-sm text-gray">
            Loading fee structure...
          </p>
        }
      >
        <EditFeeStructureForm />
      </Suspense>
    </div>
  );
}
