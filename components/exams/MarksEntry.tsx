"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import type { TableColumnsType } from "antd";
import { isAxiosError } from "axios";
import { useRouter, useSearchParams } from "next/navigation";
import PageHeader from "@/components/shared/PageHeader";
import ErrorDialog from "@/components/shared/ErrorDialog";
import SuccessDialog from "@/components/shared/SuccessDialog";
import Table from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import Checkbox from "@/components/ui/Checkbox";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import { marksEntryGrades } from "@/constants/marks-entry";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useDebounce } from "@/hooks/useDebounce";
import {
  useExamsControllerFindMarks,
  useExamsControllerFindOne,
  useExamsControllerLookup,
  useExamsControllerSaveMarks,
} from "@/app/api/endpoints";
import type {
  MarksEntryCellProps,
  MarksEntryStudent,
} from "@/types/marks-entry";
import type { FilterField } from "@/types/table-toolbar";

function StudentMarks({ student }: MarksEntryCellProps) {
  const absent =
    Form.useWatch(["students", student.id, "absent"]) ?? student.absent;
  return (
    <div className="max-w-28">
      <Input
        name={["students", student.id, "marks"]}
        type="number"
        placeholder="—"
        disabled={absent}
        ariaLabel={`Marks for ${student.name}`}
      />
    </div>
  );
}

function StudentGrade({ student, totalMarks }: MarksEntryCellProps) {
  const absent =
    Form.useWatch(["students", student.id, "absent"]) ?? student.absent;
  const watchedMarks = Form.useWatch(["students", student.id, "marks"]);
  const marks = watchedMarks === undefined ? student.marks : watchedMarks;
  if (absent) return <StatusBadge>Absent</StatusBadge>;
  if (
    marks === undefined ||
    marks === "" ||
    !Number.isFinite(Number(marks)) ||
    totalMarks <= 0
  ) {
    return <span className="text-gray">—</span>;
  }
  const percentage = (Number(marks) / totalMarks) * 100;
  const grade = marksEntryGrades.find((grade) => percentage >= grade.minimum);
  if (!grade || percentage > 100) return <span className="text-danger">—</span>;
  return <StatusBadge variant={grade.variant}>{grade.label}</StatusBadge>;
}

function MarksEntryForm({ examId }: { examId: string }) {
  const router = useRouter();
  const [form] = Form.useForm();
  const [savingAction, setSavingAction] = useState<"draft" | "submit" | null>(
    null,
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [classSectionId, setClassSectionId] = useState<string>();
  const [examSubjectId, setExamSubjectId] = useState<string>();

  const { data: lookupResponse, isLoading: lookupLoading } =
    useExamsControllerLookup();
  const examOptions = (lookupResponse?.data ?? []).map((item) => ({
    label: item.name,
    value: item.id,
  }));

  const {
    data: examResponse,
    isFetching: examFetching,
    isError: examIsError,
    refetch: refetchExam,
  } = useExamsControllerFindOne(examId, {
    query: { enabled: Boolean(examId), refetchOnMount: "always" },
  });
  const exam = examResponse?.data;

  const { options: classSectionOptions } = useClassDropdown(true);
  const examClassSectionIds = exam
    ? new Set(exam.classSections.map((item) => item.id))
    : null;
  const classOptions = examClassSectionIds
    ? classSectionOptions.filter((option) =>
        examClassSectionIds.has(option.value),
      )
    : classSectionOptions;

  const activeClassSectionId =
    classSectionId ?? exam?.classSections[0]?.id;
  const activeExamSubjectId = examSubjectId ?? exam?.dateSheet[0]?.id;
  const selectedSubject = exam?.dateSheet.find(
    (entry) => entry.id === activeExamSubjectId,
  );

  const {
    data: marksResponse,
    isFetching: marksFetching,
    isError: marksIsError,
    refetch: refetchMarks,
  } = useExamsControllerFindMarks(
    examId,
    {
      examSubjectId: activeExamSubjectId ?? "",
      classSectionId: activeClassSectionId ?? "",
      searchKey: debouncedSearch.trim() || undefined,
    },
    {
      query: {
        enabled: Boolean(examId && activeExamSubjectId && activeClassSectionId),
        refetchOnMount: "always",
      },
    },
  );
  const marksData = marksResponse?.data;
  const students: MarksEntryStudent[] = (marksData?.students ?? []).map(
    (row) => ({
      id: row.studentId,
      roll: row.roll,
      name: row.name,
      marks: row.marks ?? undefined,
      absent: row.absent,
      remarks: row.remarks ?? "",
    }),
  );
  const totalMarks = Number(
    marksData?.subject.totalMarks ?? selectedSubject?.totalMarks ?? 0,
  );

  useEffect(() => {
    if (!marksData) return;
    form.setFieldsValue({
      students: Object.fromEntries(
        marksData.students.map((student) => [
          student.studentId,
          {
            marks: student.marks ?? undefined,
            absent: student.absent,
            remarks: student.remarks ?? "",
          },
        ]),
      ),
    });
  }, [marksData, form]);

  const { mutateAsync: saveMarks } = useExamsControllerSaveMarks();

  async function handleSave(submitted: boolean) {
    if (
      !examId ||
      !activeExamSubjectId ||
      !activeClassSectionId ||
      !marksData
    )
      return;
    if (savingAction) return;

    setSavingAction(submitted ? "submit" : "draft");
    setErrorMessage(null);
    try {
      const formValues = form.getFieldsValue() as {
        students?: Record<
          string,
          { marks?: string | number; absent?: boolean; remarks?: string }
        >;
      };
      const records = marksData.students.map((student) => {
        const studentValues = formValues.students?.[student.studentId] ?? {};
        const absent = Boolean(studentValues.absent);
        const rawMarks = studentValues.marks;
        const hasMarks =
          rawMarks !== undefined &&
          rawMarks !== null &&
          String(rawMarks).trim() !== "";
        return {
          studentId: student.studentId,
          absent,
          marks: absent || !hasMarks ? null : Number(rawMarks),
          remarks: studentValues.remarks?.trim() || null,
        };
      });

      const response = await saveMarks({
        id: examId,
        data: {
          examSubjectId: activeExamSubjectId,
          classSectionId: activeClassSectionId,
          submitted,
          records,
        },
      });
      await refetchMarks();
      setSuccessMessage(response.message);
    } catch (caught) {
      const body = isAxiosError(caught)
        ? (caught.response?.data as
            | { message?: string; data?: { errors?: string[] } }
            | undefined)
        : undefined;
      setErrorMessage(
        body?.data?.errors?.[0] ??
          body?.message ??
          (caught instanceof Error ? caught.message : "Unable to save marks."),
      );
    } finally {
      setSavingAction(null);
    }
  }

  const filters: FilterField[] = [
    {
      name: "exam",
      label: "Exam",
      placeholder: "Select exam",
      options: examOptions,
      value: examId || undefined,
      allowClear: false,
      onChange: (id) => {
        if (id && id !== examId) {
          router.push(`/exams/marks?exam=${encodeURIComponent(id)}`);
        }
      },
    },
    {
      name: "classSectionId",
      label: "Class",
      placeholder: "Select class",
      options: classOptions,
      value: activeClassSectionId,
      allowClear: false,
      onChange: setClassSectionId,
    },
    {
      name: "examSubjectId",
      label: "Subject",
      placeholder: "Select subject",
      options: (exam?.dateSheet ?? []).map((entry) => ({
        label: entry.subject,
        value: entry.id,
      })),
      value: activeExamSubjectId,
      allowClear: false,
      onChange: setExamSubjectId,
    },
  ];

  const columns: TableColumnsType<MarksEntryStudent> = [
    {
      title: "Roll",
      dataIndex: "roll",
      key: "roll",
      width: 80,
      render: (roll) => <span className="font-bold text-dark">{roll}</span>,
    },
    {
      title: "Student",
      key: "student",
      width: 230,
      render: (_, student) => (
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success/10 font-bold text-primary"
          >
            {student.name.charAt(0)}
          </span>
          <span className="font-semibold text-dark">{student.name}</span>
        </div>
      ),
    },
    {
      title: `Marks (out of ${totalMarks})`,
      key: "marks",
      width: 185,
      render: (_, student) => (
        <StudentMarks student={student} totalMarks={totalMarks} />
      ),
    },
    {
      title: "Absent",
      key: "absent",
      width: 145,
      render: (_, student) => (
        <Checkbox
          name={["students", student.id, "absent"]}
          label="Absent"
          ariaLabel={`Mark ${student.name} absent`}
        />
      ),
    },
    {
      title: "Grade",
      key: "grade",
      width: 120,
      render: (_, student) => (
        <StudentGrade student={student} totalMarks={totalMarks} />
      ),
    },
    {
      title: "Remarks",
      key: "remarks",
      width: 260,
      render: (_, student) => (
        <Input
          name={["students", student.id, "remarks"]}
          placeholder="Remarks"
          ariaLabel={`Remarks for ${student.name}`}
        />
      ),
    },
  ];

  const canSave =
    Boolean(marksData) && !marksFetching && savingAction === null;

  const saveActions = (
    <>
      <Button
        variant="secondary"
        loading={savingAction === "draft"}
        disabled={!canSave}
        onClick={() => void handleSave(false)}
      >
        Save draft
      </Button>
      <Button
        loading={savingAction === "submit"}
        disabled={!canSave}
        onClick={() => void handleSave(true)}
      >
        Submit marks
      </Button>
    </>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0">
        <PageHeader
          title="Marks entry"
          breadcrumbs={[
            { title: "Exams", href: "/exams" },
            { title: "Marks entry" },
          ]}
          actions={<div className="flex flex-wrap gap-3">{saveActions}</div>}
        />
      </div>

      {(examIsError || marksIsError) && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <span>Unable to load marks.</span>
          <button
            type="button"
            className="font-bold underline"
            onClick={() => {
              void refetchExam();
              void refetchMarks();
            }}
          >
            Retry
          </button>
        </div>
      )}

      <Form
        form={form}
        component={false}
        onValuesChange={() => setErrorMessage(null)}
      >
        <Table
          columns={columns}
          data={students}
          pageSize={8}
          search={{
            placeholder: "Search by student name or roll number",
            onChange: setSearch,
          }}
          searchValue={search}
          filterFields={filters}
          defaultFiltersOpen
          loading={examFetching || marksFetching || lookupLoading}
          pagination={Boolean(marksData)}
        />
      </Form>

      <SuccessDialog
        open={successMessage !== null}
        message={successMessage ?? ""}
        onClose={() => setSuccessMessage(null)}
      />
      <ErrorDialog
        open={errorMessage !== null}
        message={errorMessage ?? ""}
        onClose={() => setErrorMessage(null)}
      />
    </div>
  );
}

export default function MarksEntry() {
  const searchParams = useSearchParams();
  const examId = searchParams.get("exam") ?? "";
  return <MarksEntryForm key={examId || "none"} examId={examId} />;
}
