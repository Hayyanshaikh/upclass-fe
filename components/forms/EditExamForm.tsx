"use client";

import { isAxiosError } from "axios";
import { useParams } from "next/navigation";
import PageHeader from "@/components/shared/PageHeader";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Loader from "@/components/ui/Loader";
import ExamForm from "@/components/forms/ExamForm";
import { useExamsControllerFindOne } from "@/app/api/endpoints";
import type { ExamRouteParams } from "@/types/exam";

export default function EditExamForm() {
  const { id } = useParams<ExamRouteParams>();
  const {
    data: response,
    isLoading,
    error,
    refetch,
  } = useExamsControllerFindOne(id, {
    query: { refetchOnMount: "always" },
  });

  if (isLoading) return <Loader />;

  if (error || !response?.data) {
    const message =
      isAxiosError(error) && error.response?.status === 404
        ? "Exam not found."
        : "Unable to load exam.";

    return (
      <div>
        <PageHeader
          title="Edit exam"
          breadcrumbs={[{ title: "Exams", href: "/exams" }, { title: "Edit" }]}
        />
        <Alert type="error" role="alert" message={message} />
        {message !== "Exam not found." && (
          <Button variant="link" onClick={() => void refetch()}>
            Retry
          </Button>
        )}
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Edit exam"
        subtitle={response.data.name}
        breadcrumbs={[{ title: "Exams", href: "/exams" }, { title: "Edit" }]}
      />
      <ExamForm key={id} exam={response.data} onSaved={refetch} />
    </div>
  );
}
