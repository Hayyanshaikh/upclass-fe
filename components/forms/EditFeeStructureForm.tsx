"use client";

import { useParams } from "next/navigation";
import FeeStructureForm from "@/components/forms/FeeStructureForm";
import PageHeader from "@/components/shared/PageHeader";
import { useFeeStructuresControllerFindOne } from "@/app/api/endpoints";

export default function EditFeeStructureForm() {
  const { id } = useParams<{ id: string }>();
  const { data: response, isFetching, error } =
    useFeeStructuresControllerFindOne(id, {
      query: { enabled: Boolean(id) },
    });

  const header = (
    <PageHeader
      title="Edit fee structure"
      compactMobile
      breadcrumbs={[
        { title: "Fee structure", href: "/fee-structure" },
        { title: "Edit" },
      ]}
    />
  );

  if (error) {
    return (
      <div>
        {header}
        <div
          role="alert"
          className="rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          Unable to load this fee structure. It may have been deleted.
        </div>
      </div>
    );
  }

  if (isFetching || !response?.data) {
    return (
      <div>
        {header}
        <p role="status" className="text-sm text-gray">
          Loading fee structure...
        </p>
      </div>
    );
  }

  return <FeeStructureForm key={response.data.id} structure={response.data} />;
}
