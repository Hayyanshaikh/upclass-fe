import type { Metadata } from "next";
import FeeStructureForm from "@/components/forms/FeeStructureForm";

export const metadata: Metadata = { title: "Add fee structure | UPCLASS" };

export default function AddFeeStructurePage() {
  return (
    <div>
      <FeeStructureForm />
    </div>
  );
}
