"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LuChevronLeft, LuDownload, LuPrinter } from "react-icons/lu";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobilePublishResultsSheet from "@/components/mobile/exams/MobilePublishResultsSheet";
import MobileIconButton from "@/components/mobile/ui/MobileIconButton";
import MobileList from "@/components/mobile/ui/MobileList";
import {
  resultsResultOptions,
  resultsSortOptions,
} from "@/constants/exam-results";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useTable } from "@/hooks/useTable";
import { exportCsv } from "@/utils/export-csv";
import {
  examsControllerResults,
  useExamsControllerFindOne,
  useExamsControllerLookup,
  useExamsControllerResults,
} from "@/app/api/endpoints";
import type {
  ExamsControllerResultsResult,
  ExamsControllerResultsSort,
} from "@/app/api/schemas";
import type { ExamResult } from "@/types/exam-results";
import type { SelectOption } from "@/types/select";

type Feedback = {
  tone: "success" | "error";
  message: string;
};

type ResultFilters = {
  exam?: string;
  classSectionId?: string;
  result?: ExamsControllerResultsResult | "any";
  sort?: ExamsControllerResultsSort;
};

function ResultCardBody({ student }: { student: ExamResult }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success/10 text-xs font-bold text-primary"
      >
        {student.name.charAt(0)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold text-dark">
            {student.name}
          </p>
          <StatusBadge
            variant={student.result === "Pass" ? "success" : "danger"}
          >
            {student.result}
          </StatusBadge>
        </div>
        <p className="mt-0.5 truncate text-xs text-gray">
          Rank {student.rank} · Roll {student.roll}
        </p>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="text-xs font-semibold text-dark">
            {student.total} / {student.maximum}
          </span>
          <span className="text-xs text-gray">
            · {student.percentage.toFixed(1)}%
          </span>
          <StatusBadge variant={student.grade === "F" ? "danger" : "success"}>
            {student.grade}
          </StatusBadge>
        </div>
      </div>
    </div>
  );
}

type MobileResultsContentProps = {
  activeExamId: string;
  examOptions: SelectOption[];
  lookupLoading: boolean;
};

function MobileResultsContent({
  activeExamId,
  examOptions,
  lookupLoading,
}: MobileResultsContentProps) {
  const router = useRouter();
  const { canEdit } = useRolePermission("exams_results");
  const [publishOpen, setPublishOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const { data: examResponse, refetch: refetchExam } =
    useExamsControllerFindOne(activeExamId, {
      query: { enabled: Boolean(activeExamId) },
    });
  const exam = examResponse?.data;
  const classSectionOptions = (exam?.classSections ?? []).map((item) => ({
    label: item.label,
    value: item.id,
  }));

  const {
    page,
    pageSize,
    search,
    filters,
    setPage,
    setSearch,
    setFilters,
  } = useTable<ResultFilters>({
    pageSize: 10,
    debounceMs: 400,
    initialFilters: { result: "any", sort: "rank" },
  });

  const activeClassSectionId =
    filters.classSectionId ?? exam?.classSections[0]?.id;
  const resultFilter = filters.result ?? "any";
  const sortFilter = filters.sort ?? "rank";

  const { data: response, isFetching, isError, refetch } =
    useExamsControllerResults(
      activeExamId,
      {
        classSectionId: activeClassSectionId,
        result: resultFilter === "any" ? undefined : resultFilter,
        sort: sortFilter,
        searchKey: search.trim() || undefined,
        limit: page * pageSize,
        offset: 0,
      },
      { query: { enabled: Boolean(activeExamId) } },
    );
  const rows = response?.data ?? [];
  const total = response?.total ?? 0;
  const summary = response?.summary;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  function applyFilters(next: Partial<ResultFilters>) {
    if (next.exam && next.exam !== activeExamId) {
      router.push(`/exams/results?exam=${encodeURIComponent(next.exam)}`);
      return;
    }
    setFilters({
      classSectionId: next.classSectionId || undefined,
      result: next.result ?? "any",
      sort: next.sort ?? "rank",
    });
  }

  async function handleExport() {
    if (!activeExamId) return;
    setExporting(true);
    try {
      const result = await examsControllerResults(activeExamId, {
        classSectionId: activeClassSectionId,
        result: resultFilter === "any" ? undefined : resultFilter,
        sort: sortFilter,
        searchKey: search.trim() || undefined,
        limit: 1000,
        offset: 0,
      });
      const slug = (exam?.name ?? "exam")
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-+|-+$/g, "")
        .toLowerCase();
      exportCsv(`results-${slug || "exam"}.csv`, [
        [
          "Rank",
          "Student",
          "Roll",
          "Total",
          "Maximum",
          "Percentage",
          "Grade",
          "Result",
        ],
        ...result.data.map((row) => [
          String(row.rank),
          row.name,
          row.roll,
          String(row.total),
          String(row.maximum),
          `${row.percentage.toFixed(1)}%`,
          row.grade,
          row.result,
        ]),
      ]);
    } catch {
      setFeedback({
        tone: "error",
        message: "Unable to export results. Please try again.",
      });
    } finally {
      setExporting(false);
    }
  }

  function handlePrintAll() {
    if (!activeExamId || !activeClassSectionId) return;
    router.push(
      `/exams/results/card?exam=${encodeURIComponent(activeExamId)}&classSection=${encodeURIComponent(activeClassSectionId)}&print=1`,
    );
  }

  function openResultCard(student: ExamResult, print: boolean) {
    const printQuery = print ? "&print=1" : "";
    router.push(
      `/exams/results/card?student=${encodeURIComponent(student.studentId)}&exam=${encodeURIComponent(activeExamId)}${printQuery}`,
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-20">
      <div className="flex items-center gap-2">
        <MobileIconButton variant="ghost" href="/exams" label="Back to exams">
          <LuChevronLeft size={22} aria-hidden="true" />
        </MobileIconButton>
        <h1 className="text-lg font-bold text-dark">Results</h1>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          fullWidth
          className="min-h-11! gap-2 font-semibold"
          loading={exporting}
          disabled={!activeExamId}
          onClick={() => void handleExport()}
        >
          <LuDownload size={18} aria-hidden="true" />
          Export CSV
        </Button>
        <Button
          variant="secondary"
          fullWidth
          className="min-h-11! gap-2 font-semibold"
          disabled={!activeExamId || !activeClassSectionId}
          onClick={handlePrintAll}
        >
          <LuPrinter size={18} aria-hidden="true" />
          Print all cards
        </Button>
        {canEdit && (
          <Button
            fullWidth
            className="col-span-2 min-h-11! font-semibold"
            disabled={!exam || exam.isPublished}
            onClick={() => setPublishOpen(true)}
          >
            Publish results
          </Button>
        )}
      </div>

      <MobileList
        items={rows}
        rowKey={(student) => student.id}
        renderItem={(student) => (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-3">
            <button
              type="button"
              aria-label={`View result card for ${student.name}`}
              onClick={() => openResultCard(student, false)}
              className="flex min-w-0 flex-1 items-center text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ResultCardBody student={student} />
            </button>
            <MobileIconButton
              variant="secondary"
              label={`Print card for ${student.name}`}
              onClick={() => openResultCard(student, true)}
            >
              <LuPrinter size={18} aria-hidden="true" />
            </MobileIconButton>
          </div>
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
              placeholder: "All classes",
              options: classSectionOptions,
            },
            {
              name: "result",
              label: "Result",
              options: resultsResultOptions,
            },
            {
              name: "sort",
              label: "Sort by",
              options: resultsSortOptions,
            },
          ],
          values: {
            exam: activeExamId || undefined,
            classSectionId: activeClassSectionId,
            result: resultFilter,
            sort: sortFilter,
          },
          onApply: applyFilters,
        }}
        loading={
          lookupLoading || (isFetching && rows.length === 0 && !isError)
        }
        loadingMore={isFetching && rows.length > 0}
        error={isError && rows.length === 0}
        onRetry={() => void refetch()}
        hasMore={page < lastPage && rows.length > 0}
        onLoadMore={() => setPage(page + 1)}
        emptyText="No results found."
      />

      {exam && (
        <MobilePublishResultsSheet
          open={publishOpen}
          exam={exam}
          summary={summary}
          onClose={() => setPublishOpen(false)}
          onPublished={async (message) => {
            setPublishOpen(false);
            await Promise.all([refetch(), refetchExam()]);
            setFeedback({ tone: "success", message });
          }}
        />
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

export default function MobileResults() {
  const searchParams = useSearchParams();
  const examParam = searchParams.get("exam") ?? "";
  const { data: lookupResponse, isLoading: lookupLoading } =
    useExamsControllerLookup();
  const examOptions = (lookupResponse?.data ?? []).map((item) => ({
    label: item.name,
    value: item.id,
  }));
  const activeExamId = examParam || lookupResponse?.data?.[0]?.id || "";

  return (
    <MobileResultsContent
      key={activeExamId}
      activeExamId={activeExamId}
      examOptions={examOptions}
      lookupLoading={lookupLoading}
    />
  );
}
