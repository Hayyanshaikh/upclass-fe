"use client";

import { useState } from "react";
import dayjs from "dayjs";
import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";
import { LuChevronRight, LuDownload, LuFileText, LuPlus } from "react-icons/lu";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileConfirmDialog from "@/components/mobile/dialogs/MobileConfirmDialog";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobileExamDetailsSheet from "@/components/mobile/exams/MobileExamDetailsSheet";
import MobileExamForm from "@/components/mobile/forms/MobileExamForm";
import MobileIconButton from "@/components/mobile/ui/MobileIconButton";
import MobileList from "@/components/mobile/ui/MobileList";
import Button from "@/components/ui/Button";
import { DISPLAY_DATE } from "@/constants/date-formats";
import {
  examStatusOptions,
  examStatusVariants,
  examTypeOptions,
} from "@/constants/exams";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useTable } from "@/hooks/useTable";
import { exportCsv } from "@/utils/export-csv";
import {
  examsControllerFindAll,
  useExamsControllerFindAll,
  useExamsControllerRemove,
} from "@/app/api/endpoints";
import type {
  ExamDto,
  ExamsControllerFindAllStatus,
  ExamsControllerFindAllType,
} from "@/app/api/schemas";

type Feedback = {
  tone: "success" | "error";
  message: string;
};

type ExamFilters = {
  classId?: string;
  type?: ExamsControllerFindAllType;
  status?: ExamsControllerFindAllStatus;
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

function formatExamDates(exam: ExamDto) {
  const start = dayjs(exam.startDate);
  const end = dayjs(exam.endDate);
  if (start.isSame(end, "day")) return start.format(DISPLAY_DATE);
  return `${start.format(DISPLAY_DATE)} – ${end.format(DISPLAY_DATE)}`;
}

function ExamCardBody({ exam }: { exam: ExamDto }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-semibold text-dark">{exam.name}</p>
        <StatusBadge variant={examStatusVariants[exam.status]}>
          {exam.status}
        </StatusBadge>
      </div>
      <p className="mt-0.5 truncate text-xs text-gray">
        {exam.type} · {exam.classes}
      </p>
      <p className="mt-0.5 truncate text-xs text-gray">
        {formatExamDates(exam)} · {exam.subjects} subjects
      </p>
    </div>
  );
}

export default function MobileExams() {
  const router = useRouter();
  const { canCreate, canEdit, canDelete } = useRolePermission("exams_results");
  const { options: classOptions } = useClassDropdown();

  const [detailsExam, setDetailsExam] = useState<ExamDto | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamDto | undefined>();
  const [deletingExam, setDeletingExam] = useState<ExamDto | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [exporting, setExporting] = useState(false);
  const [listResetSignal, setListResetSignal] = useState(0);

  const {
    page,
    pageSize,
    search,
    filters,
    setPage,
    setSearch,
    setFilters,
  } = useTable<ExamFilters>({ pageSize: 10, debounceMs: 400 });

  const { data: response, isFetching, isError, refetch } =
    useExamsControllerFindAll({
      searchKey: search || undefined,
      type: filters.type,
      status: filters.status,
      classId: filters.classId,
      limit: page * pageSize,
      offset: 0,
    });

  const { mutateAsync: removeExam, isPending: isDeleting } =
    useExamsControllerRemove();

  const exams = response?.data ?? [];
  const total = response?.total ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  function resetListing() {
    const hasActiveQuery =
      page > 1 ||
      search !== "" ||
      filters.classId !== undefined ||
      filters.type !== undefined ||
      filters.status !== undefined;

    setSearch("");
    setFilters({
      classId: undefined,
      type: undefined,
      status: undefined,
    });
    setPage(1);
    setListResetSignal((signal) => signal + 1);

    if (!hasActiveQuery) void refetch();
  }

  async function handleSaved(message: string) {
    const wasCreating = !editingExam;
    setFormOpen(false);
    setEditingExam(undefined);
    if (wasCreating && page > 1) {
      setPage(1);
    }
    await refetch();
    setFeedback({ tone: "success", message });
  }

  async function handleDelete() {
    if (!deletingExam) return;

    try {
      await removeExam({ id: deletingExam.id });
      setDeletingExam(null);
      setFeedback({
        tone: "success",
        message: "Exam deleted successfully.",
      });
      resetListing();
    } catch (error) {
      setDeletingExam(null);
      setFeedback({
        tone: "error",
        message: getErrorMessage(error, "Unable to delete exam."),
      });
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      const result = await examsControllerFindAll({
        searchKey: search || undefined,
        type: filters.type,
        status: filters.status,
        classId: filters.classId,
        limit: 1000,
        offset: 0,
      });
      exportCsv("exams.csv", [
        [
          "Exam",
          "Type",
          "Classes",
          "Start date",
          "End date",
          "Subjects",
          "Status",
        ],
        ...result.data.map((exam) => [
          exam.name,
          exam.type,
          exam.classes,
          dayjs(exam.startDate).format(DISPLAY_DATE),
          dayjs(exam.endDate).format(DISPLAY_DATE),
          String(exam.subjects),
          exam.status,
        ]),
      ]);
    } catch {
      setFeedback({
        tone: "error",
        message: "Unable to export exams. Please try again.",
      });
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 pb-20">
      <h1 className="text-lg font-bold text-dark">Exams &amp; Results</h1>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          fullWidth
          className="min-h-11! gap-2 font-semibold"
          onClick={() => router.push("/exams/results")}
        >
          <LuFileText size={18} aria-hidden="true" />
          Results
        </Button>
        <Button
          variant="secondary"
          fullWidth
          className="min-h-11! gap-2 font-semibold"
          loading={exporting}
          onClick={() => void handleExport()}
        >
          <LuDownload size={18} aria-hidden="true" />
          Export CSV
        </Button>
      </div>

      <MobileList
        items={exams}
        rowKey={(exam) => exam.id}
        renderItem={(exam) => (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-4">
            <button
              type="button"
              aria-label={`View ${exam.name} exam`}
              onClick={() => setDetailsExam(exam)}
              className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ExamCardBody exam={exam} />
              <LuChevronRight
                size={18}
                className="shrink-0 text-gray"
                aria-hidden="true"
              />
            </button>
          </div>
        )}
        search={{
          placeholder: "Search exam name",
          onChange: setSearch,
        }}
        filters={{
          fields: [
            {
              name: "classId",
              label: "Class",
              placeholder: "All classes",
              options: classOptions,
            },
            {
              name: "type",
              label: "Type",
              placeholder: "Any type",
              options: examTypeOptions,
            },
            {
              name: "status",
              label: "Status",
              placeholder: "Any status",
              options: examStatusOptions,
            },
          ],
          values: {
            classId: filters.classId,
            type: filters.type,
            status: filters.status,
          },
          onApply: (next) =>
            setFilters({
              classId: next.classId || undefined,
              type: next.type || undefined,
              status: next.status || undefined,
            }),
        }}
        loading={isFetching && exams.length === 0 && !isError}
        loadingMore={isFetching && exams.length > 0}
        error={isError && exams.length === 0}
        onRetry={() => void refetch()}
        hasMore={page < lastPage && exams.length > 0}
        onLoadMore={() => setPage(page + 1)}
        resetSignal={listResetSignal}
        emptyText="No exams found."
      />

      {canCreate && (
        <MobileIconButton
          variant="fab"
          label="Add exam"
          onClick={() => {
            setEditingExam(undefined);
            setFormOpen(true);
          }}
        >
          <LuPlus size={24} aria-hidden="true" />
        </MobileIconButton>
      )}

      <MobileExamDetailsSheet
        open={detailsExam !== null}
        exam={detailsExam}
        canEdit={canEdit}
        canDelete={canDelete}
        onClose={() => setDetailsExam(null)}
        onEdit={() => {
          const exam = detailsExam;
          setDetailsExam(null);
          if (!exam) return;
          setEditingExam(exam);
          setFormOpen(true);
        }}
        onEnterMarks={() => {
          const exam = detailsExam;
          setDetailsExam(null);
          if (!exam) return;
          router.push(`/exams/marks?exam=${encodeURIComponent(exam.id)}`);
        }}
        onDelete={() => {
          const exam = detailsExam;
          setDetailsExam(null);
          if (!exam) return;
          setDeletingExam(exam);
        }}
      />

      <MobileExamForm
        open={formOpen}
        exam={editingExam}
        onClose={() => {
          setFormOpen(false);
          setEditingExam(undefined);
        }}
        onSaved={handleSaved}
        onDelete={
          canDelete
            ? () => {
                const exam = editingExam;
                setFormOpen(false);
                setEditingExam(undefined);
                if (exam) setDeletingExam(exam);
              }
            : undefined
        }
      />

      <MobileConfirmDialog
        open={deletingExam !== null}
        title="Delete exam?"
        description={
          deletingExam
            ? `${deletingExam.name}, its date sheet and all entered marks will be removed. This cannot be undone.`
            : "Delete this exam?"
        }
        confirmText="Delete"
        cancelText="Cancel"
        danger
        confirmLoading={isDeleting}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeletingExam(null)}
      />

      <MobileFeedbackDialog
        open={feedback !== null}
        tone={feedback?.tone ?? "success"}
        message={feedback?.message ?? ""}
        onClose={() => setFeedback(null)}
      />
    </div>
  );
}
