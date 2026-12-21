"use client";

import { isAxiosError } from "axios";
import { useParams } from "next/navigation";
import { usePlansControllerFindOne } from "@/app/api/endpoints";
import PageHeader from "@/components/shared/PageHeader";
import PlanForm from "@/components/forms/PlanForm";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Loader from "@/components/ui/Loader";
import { ROUTE_NAMES } from "@/constants/routes";

export default function EditPlanForm() {
  const { id } = useParams<{ id: string }>();
  const { data: response, isLoading, error, refetch } =
    usePlansControllerFindOne(id, {
      query: { refetchOnMount: "always" },
    });

  if (isLoading) return <Loader />;

  if (error || !response?.data) {
    const message =
      isAxiosError(error) && error.response?.status === 404
        ? "Plan not found."
        : "Unable to load plan.";

    return (
      <div>
        <PageHeader
          title="Edit plan"
          breadcrumbs={[
            { title: "Plans", href: ROUTE_NAMES.planListing },
            { title: "Edit plan" },
          ]}
        />
        <Alert type="error" role="alert" message={message} />
        {message !== "Plan not found." && (
          <Button variant="link" onClick={() => void refetch()}>
            Retry
          </Button>
        )}
      </div>
    );
  }

  return <PlanForm key={id} plan={response.data} onSaved={refetch} />;
}