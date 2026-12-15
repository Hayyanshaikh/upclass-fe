"use client";

import { useState } from "react";
import type { TableColumnsType } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { LuEye, LuPrinter } from "react-icons/lu";
import PageHeader from "@/components/shared/PageHeader";
import ActionButtons from "@/components/shared/ActionButtons";
import ErrorDialog from "@/components/shared/ErrorDialog";
import Table from "@/components/ui/Table";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import PublishResultsDialog from "@/components/dialogs/PublishResultsDialog";
import {
  resultsHeaderActions,
  resultsResultOptions,
  resultsSortOptions,
} from "@/constants/exam-results";
import { useDebounce } from "@/hooks/useDebounce";
import { useRolePermission } from "@/hooks/useRolePermission";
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
import type { FilterField } from "@/types/table-toolbar";

const PAGE_SIZE = 10;

export default function Results() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { canEdit } = useRolePermission("exams_results");
  const examParam = searchParams.get("exam") ?? "";

  const { data: lookupResponse } = useExamsControllerLookup();
  const examOptions = (lookupResponse?.data ?? []).map((item) => ({
    label: item.name,
    value: item.id,
  }));
  const activeExamId = examParam || lookupResponse?.data?.[0]?.id || "";

  const { data: examResponse, refetch: refetchExam } =
    useExamsControllerFindOne(activeExamId, {
      query: { enabled: Boolean(activeExamId) },
    });
  const exam = examResponse?.data;
  const classSectionOptions = (exam?.classSections ?? []).map((item) => ({
    label: item.label,
    value: item.id,
  }));

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [classSectionId, setClassSectionId] = useState<string>();
  const [result, setResult] = useState<ExamsControllerResultsResult | "any">(
    "any",
  );
  const [sort, setSort] = useState<ExamsControllerResultsSort>("rank");
  const [publishOpen, setPublishOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeClassSectionId = classSectionId ?? exam?.classSections[0]?.id;

  const params = {
    classSectionId: activeClassSectionId,
    result: result === "any" ? undefined : result,
    sort,
    searchKey: debouncedSearch.trim() || undefined,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  };

  const {
    data: response,
    isFetching,
    isError,
    refetch,
  } = useExamsControllerResults(activeExamId, params, {
    query: { enabled: Boolean(activeExamId) },
  });
  const rows = response?.data ?? [];
  const total = response?.total ?? 0;
  const summary = response?.summary;

  function handleExamChange(nextExamId: string | undefined) {
    if (!nextExamId || nextExamId === activeExamId) return;
    setPage(1);
    setSearch("");
    setClassSectionId(undefined);
    setResult("any");
    setSort("rank");
    router.push(`/exams/results?exam=${encodeURIComponent(nextExamId)}`);
  }

  async function handleExport() {
    if (!activeExamId) return;
    setExporting(true);
    try {
      const response = await examsControllerResults(activeExamId, {
        classSectionId: activeClassSectionId,
        result: result === "any" ? undefined : result,
        sort,
        searchKey: debouncedSearch.trim() || undefined,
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
        ...response.data.map((row) => [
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
      setErrorMessage("Unable to export results. Please try again.");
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

  const filters: FilterField[] = [
    {
      name: "exam",
      label: "Exam",
      options: examOptions,
      value: activeExamId,
      allowClear: false,
      onChange: handleExamChange,
    },
    {
      name: "classSectionId",
      label: "Class",
      placeholder: "All classes",
      options: classSectionOptions,
      value: activeClassSectionId,
      allowClear: false,
      onChange: (value) => {
        setClassSectionId(value);
        setPage(1);
      },
    },
    {
      name: "result",
      label: "Result",
      options: resultsResultOptions,
      value: result,
      allowClear: false,
      onChange: (value) => {
        setResult((value ?? "any") as ExamsControllerResultsResult | "any");
        setPage(1);
      },
    },
    {
      name: "sort",
      label: "Sort by",
      options: resultsSortOptions,
      value: sort,
      allowClear: false,
      onChange: (value) => {
        setSort((value ?? "rank") as ExamsControllerResultsSort);
        setPage(1);
      },
    },
  ];

  const columns: TableColumnsType<ExamResult> = [
    {
      title: "Rank",
      dataIndex: "rank",
      key: "rank",
      width: 90,
      render: (rank) => <span className="font-bold text-dark">{rank}</span>,
    },
    {
      title: "Student",
      key: "student",
      width: 270,
      render: (_, student) => (
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success/10 font-bold text-primary"
          >
            {student.name.charAt(0)}
          </span>
          <div>
            <p className="font-semibold text-dark">{student.name}</p>
            <p className="mt-0.5 text-xs text-gray">Roll {student.roll}</p>
          </div>
        </div>
      ),
    },
    {
      title: "Total",
      key: "total",
      width: 145,
      render: (_, student) => `${student.total} / ${student.maximum}`,
    },
    {
      title: "Percentage",
      key: "percentage",
      width: 155,
      render: (_, student) => `${student.percentage.toFixed(1)}%`,
    },
    {
      title: "Grade",
      key: "grade",
      width: 100,
      render: (_, student) => (
        <StatusBadge variant={student.grade === "F" ? "danger" : "success"}>
          {student.grade}
        </StatusBadge>
      ),
    },
    {
      title: "Result",
      key: "result",
      width: 120,
      render: (_, student) => (
        <StatusBadge variant={student.result === "Pass" ? "success" : "danger"}>
          {student.result}
        </StatusBadge>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 110,
      render: (_, student) => (
        <ActionButtons
          actions={[
            {
              label: "View result",
              icon: LuEye,
              onClick: () =>
                router.push(
                  `/exams/results/card?student=${encodeURIComponent(student.studentId)}&exam=${encodeURIComponent(activeExamId)}`,
                ),
            },
            {
              label: "Print card",
              icon: LuPrinter,
              onClick: () =>
                router.push(
                  `/exams/results/card?student=${encodeURIComponent(student.studentId)}&exam=${encodeURIComponent(activeExamId)}&print=1`,
                ),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0">
        <PageHeader
          title="Results"
          breadcrumbs={[
            { title: "Exams", href: "/exams" },
            { title: "Results" },
          ]}
          actions={
            <div className="flex flex-wrap gap-3">
              {resultsHeaderActions.map((action) => {
                if (action.label === "Publish results") {
                  if (!canEdit) return null;
                  return (
                    <Button
                      key={action.label}
                      disabled={!exam || exam.isPublished}
                      onClick={() => setPublishOpen(true)}
                    >
                      {action.label}
                    </Button>
                  );
                }
                if (action.label === "Print all cards") {
                  return (
                    <Button
                      key={action.label}
                      variant="secondary"
                      disabled={!activeExamId || !activeClassSectionId}
                      onClick={handlePrintAll}
                    >
                      {action.label}
                    </Button>
                  );
                }
                return (
                  <Button
                    key={action.label}
                    variant="secondary"
                    loading={exporting}
                    disabled={!activeExamId}
                    onClick={() => void handleExport()}
                  >
                    {action.label}
                  </Button>
                );
              })}
            </div>
          }
        />
      </div>

      {isError && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <span>Unable to load results.</span>
          <button
            type="button"
            className="font-bold underline"
            onClick={() => void refetch()}
          >
            Retry
          </button>
        </div>
      )}

      <Table
        key={activeExamId}
        columns={columns}
        data={rows}
        total={total}
        current={page}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        loading={isFetching}
        search={{
          placeholder: "Search by student name or roll number",
          onChange: (value) => {
            setSearch(value);
            setPage(1);
          },
        }}
        searchValue={search}
        filterFields={filters}
      />

      {exam && (
        <PublishResultsDialog
          exam={exam}
          summary={summary}
          open={publishOpen}
          onClose={() => setPublishOpen(false)}
          afterClose={() => undefined}
          onPublished={async () => {
            await refetch();
            await refetchExam();
          }}
        />
      )}

      <ErrorDialog
        open={errorMessage !== null}
        message={errorMessage ?? ""}
        onClose={() => setErrorMessage(null)}
      />
    </div>
  );
}
