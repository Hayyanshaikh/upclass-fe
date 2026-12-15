import type { Metadata } from "next";
import EditExamForm from "@/components/forms/EditExamForm";

export const metadata: Metadata = { title: "Edit exam | UPCLASS" };

export default function EditExamPage() {
  return <EditExamForm />;
}
