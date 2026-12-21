"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import { useRouter, useSearchParams } from "next/navigation";
import { LuChevronLeft } from "react-icons/lu";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import StatusBadge from "@/components/ui/StatusBadge";
import Switch from "@/components/ui/Switch";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobileIconButton from "@/components/mobile/ui/MobileIconButton";
import MobileList from "@/components/mobile/ui/MobileList";
import { marksEntryGrades } from "@/constants/marks-entry";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useDebounce } from "@/hooks/useDebounce";
import { useRolePermission } from "@/hooks/useRolePermission";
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

type Feedback = {
  tone: "success" | "error";
  message: string;
};

type MarksFilters = {
  exam?: string;
  classSectionId?: string;
  examSubjectId?: string;
};

function getErrorMessage(error: unknown, fallback: string) {
  if (!isAxiosError(error)) {
    return error instanceof Error ? error.message : fallback;
  }

  const body = error.response?.data as
    | { message?: string; data?: { errors?: string[] } }
    | undefined;

  return body?.data?.errors?.[0] ?? body?.message ?? fallback;
}

function StudentGradeBadge({ student, totalMarks }: MarksEntryCellProps) {
  const form = Form.useFormInstance();
  const absent =
    Form.useWatch(["students", student.id, "absent"], form) ?? student.absent;
  const watchedMarks = Form.useWatch(["students", student.id, "marks"], form);
  const marks = watchedMarks === undefined ? student.marks : watchedMarks;

  if (absent) return <StatusBadge>Absent</StatusBadge>;
  if (
    marks === undefined ||
    marks === "" ||
    !Number.isFinite(Number(marks)) ||
    totalMarks <= 0
  ) {
    return <span className="text-xs text-gray">—</span>;
  }

  const percentage = (Number(marks) / totalMarks) * 100;
  const grade = marksEntryGrades.find((grade) => percentage >= grade.minimum);
  if (!grade || percentage > 100) {
    return <span className="text-xs font-semibold text-danger">—</span>;
  }
  return <StatusBadge variant={grade.variant}>{grade.label}</StatusBadge>;
}

function StudentCard({
  student,
  totalMarks,
}: {
  student: MarksEntryStudent;
  totalMarks: number;
}) {
  const form = Form.useFormInstance();
  const absent =
    Form.useWatch(["students", student.id, "absent"], form) ?? student.absent;

  return (
    <div className="rounded-lg border border-border bg-background p-3">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success/10 text-xs font-bold text-primary"
        >
          {student.name.charAt(0)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-dark">
            {student.name}
          </p>
          <p className="text-xs text-gray">Roll {student.roll}</p>
        </div>
        <StudentGradeBadge student={student} totalMarks={totalMarks} />
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <Input
          name={["students", student.id, "marks"]}
          label={`Marks / ${totalMarks}`}
          type="number"
          placeholder="—"
          disabled={Boolean(absent)}
          ariaLabel={`Marks for ${student.name}`}
        />
        <Input
          name={["students", student.id, "remarks"]}
          label="Remarks"
          placeholder="Remarks"
          ariaLabel={`Remarks for ${student.name}`}
        />
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-border pt-2">
        <span className="text-sm font-semibold text-dark">Absent</span>
        <Switch
          checked={Boolean(absent)}
          ariaLabel={`Mark ${student.name} absent`}
          onChange={(checked) =>
            form.setFieldValue(["students", student.id, "absent"], checked)
          }
        />
      </div>
    </div>
  );
}

function MobileMarksEntryContent({ examId }: { examId: string }) {
  const router = useRouter();
  const [form] = Form.useForm();
  const { canEdit } = useRolePermission("exams_results");
  const [savingAction, setSavingAction] = useState<"draft" | "submit" | null>(
    null,
  );
  const [feedback, setFeedback] = useState<Feedback | null>(null);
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

  const activeClassSectionId = classSectionId ?? exam?.classSections[0]?.id;
  const activeExamSubjectId = examSubjectId ?? exam?.dateSheet[0]?.id;
  const selectedSubject = exam?.dateSheet.find(
    (entry) => entry.id === activeExamSubjectId,
  );
  const selectedClassLabel = classOptions.find(
    (option) => option.value === activeClassSectionId,
  )?.label;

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
    ) {
      return;
    }
    if (savingAction) return;

    setSavingAction(submitted ? "submit" : "draft");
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
      setFeedback({ tone: "success", message: response.message });
    } catch (error) {
      setFeedback({
        tone: "error",
        message: getErrorMessage(error, "Unable to save marks."),
      });
    } finally {
      setSavingAction(null);
    }
  }

  function applyFilters(next: Partial<MarksFilters>) {
    if (next.exam && next.exam !== examId) {
      router.push(`/exams/marks?exam=${encodeURIComponent(next.exam)}`);
      return;
    }
    setClassSectionId(next.classSectionId || undefined);
    setExamSubjectId(next.examSubjectId || undefined);
  }

  const contextLine = [exam?.name, selectedClassLabel, selectedSubject?.subject]
    .filter(Boolean)
    .join(" · ");
  const canSave =
    Boolean(marksData) && !marksFetching && savingAction === null;

  return (
    <div className="flex flex-col gap-4 pb-20">
      <div className="flex items-center gap-2">
        <MobileIconButton
          variant="ghost"
          href="/exams"
          label="Back to exams"
        >
          <LuChevronLeft size={22} aria-hidden="true" />
        </MobileIconButton>
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-dark">Marks entry</h1>
          {contextLine && (
            <p className="truncate text-xs text-gray">{contextLine}</p>
          )}
        </div>
      </div>

      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        className="[&_.ant-form-item]:mb-0"
      >
        <MobileList
          items={students}
          rowKey={(student) => student.id}
          renderItem={(student) => (
            <StudentCard student={student} totalMarks={totalMarks} />
          )}
          search={{
            placeholder: "Search by student name or roll number",
            onChange: setSearch,
          }}
          filters={{
            fields: [
              {
                name: "exam",
                label: "Exam",
                placeholder: "Select exam",
                options: examOptions,
              },
              {
                name: "classSectionId",
                label: "Class",
                placeholder: "Select class",
                options: classOptions,
              },
              {
                name: "examSubjectId",
                label: "Subject",
                placeholder: "Select subject",
                options: (exam?.dateSheet ?? []).map((entry) => ({
                  label: entry.subject,
                  value: entry.id,
                })),
              },
            ],
            values: {
              exam: examId || undefined,
              classSectionId: activeClassSectionId,
              examSubjectId: activeExamSubjectId,
            },
            onApply: applyFilters,
          }}
          loading={
            (lookupLoading || examFetching || marksFetching) &&
            students.length === 0 &&
            !examIsError &&
            !marksIsError
          }
          loadingMore={marksFetching && students.length > 0}
          error={(examIsError || marksIsError) && students.length === 0}
          onRetry={() => {
            void refetchExam();
            void refetchMarks();
          }}
          emptyText={
            examId
              ? "No students found."
              : "Select an exam to enter marks."
          }
        />
      </Form>

      {canEdit && (
        <div className="flex items-center gap-2">
          <Button
            fullWidth
            variant="secondary"
            loading={savingAction === "draft"}
            disabled={!canSave}
            onClick={() => void handleSave(false)}
          >
            Save draft
          </Button>
          <Button
            fullWidth
            className="min-h-12! font-bold!"
            loading={savingAction === "submit"}
            disabled={!canSave}
            onClick={() => void handleSave(true)}
          >
            Submit marks
          </Button>
        </div>
      )}

      <MobileFeedbackDialog
        open={feedback !== null}
        tone={feedback?.tone ?? "success"}
        message={feedback?.message ?? ""}
        onClose={() => setFeedback(null)}
      />
    </div>
  );
}

export default function MobileMarksEntry() {
  const searchParams = useSearchParams();
  const examId = searchParams.get("exam") ?? "";
  return <MobileMarksEntryContent key={examId || "none"} examId={examId} />;
}
