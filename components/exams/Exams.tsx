"use client";

import { useState } from "react";
import dayjs from "dayjs";
import { isAxiosError } from "axios";
import type { TableColumnsType } from "antd";
import { useRouter } from "next/navigation";
import { LuEye, LuFileText, LuPencil, LuTrash2 } from "react-icons/lu";
import PageHeader from "@/components/shared/PageHeader";
import ActionButtons from "@/components/shared/ActionButtons";
import ErrorDialog from "@/components/shared/ErrorDialog";
import SuccessDialog from "@/components/shared/SuccessDialog";
import DeleteDialog from "@/components/shared/DeleteDialog";
import Table from "@/components/ui/Table";
import StatusBadge from "@/components/ui/StatusBadge";
import ExamDetailsDialog from "@/components/dialogs/ExamDetailsDialog";
import {
  examStatusOptions,
  examStatusVariants,
  examToolbarActions,
  examTypeOptions,
} from "@/constants/exams";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useDebounce } from "@/hooks/useDebounce";
import { useRolePermission } from "@/hooks/useRolePermission";
import { exportCsv } from "@/utils/export-csv";
import {
  examsControllerFindAll,
  useExamsControllerFindAll,
  useExamsControllerRemove,
} from "@/app/api/endpoints";
import type {
  ExamsControllerFindAllStatus,
  ExamsControllerFindAllType,
} from "@/app/api/schemas";
import type { Exam } from "@/types/exam";
import type { FilterField, TableAction } from "@/types/table-toolbar";

const PAGE_SIZE = 10;

function getErrorMessage(
  error: unknown,
  fallback: string,
): string {
  const body = isAxiosError(error)
    ? (error.response?.data as
        | { message?: string; data?: { errors?: string[] } }
        | undefined)
    : undefined;
  return (
    body?.data?.errors?.[0] ??
    body?.message ??
    (error instanceof Error ? error.message : fallback)
  );
}

function formatExamDates(exam: Exam) {
  const start = dayjs(exam.startDate);
  const end = dayjs(exam.endDate);
  if (start.isSame(end, "day")) return start.format("DD MMM YYYY");
  return `${start.format("DD MMM YYYY")} – ${end.format("DD MMM YYYY")}`;
}

export default function Exams() {
  const router = useRouter();
  const { canCreate, canEdit, canDelete } = useRolePermission("exams_results");
  const { options: classOptions } = useClassDropdown();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [page, setPage] = useState(1);
  const [classId, setClassId] = useState<string>();
  const [examType, setExamType] = useState<ExamsControllerFindAllType>();
  const [status, setStatus] = useState<ExamsControllerFindAllStatus>();

  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editAfterClose, setEditAfterClose] = useState(false);
  const [examToDelete, setExamToDelete] = useState<Exam | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const params = {
    searchKey: debouncedSearch.trim() || undefined,
    type: examType,
    status,
    classId,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  };

  const {
    data: response,
    isFetching,
    error,
    refetch,
  } = useExamsControllerFindAll(params);
  const { mutateAsync: removeExam } = useExamsControllerRemove();

  const rows = response?.data ?? [];
  const total = response?.total ?? 0;

  const filters: FilterField[] = [
    {
      name: "classId",
      label: "Class",
      placeholder: "All classes",
      options: classOptions,
      value: classId,
      onChange: (value) => {
        setClassId(value);
        setPage(1);
      },
    },
    {
      name: "type",
      label: "Type",
      placeholder: "Any type",
      options: examTypeOptions,
      value: examType,
      onChange: (value) => {
        setExamType(value as ExamsControllerFindAllType | undefined);
        setPage(1);
      },
    },
    {
      name: "status",
      label: "Status",
      placeholder: "Any status",
      options: examStatusOptions,
      value: status,
      onChange: (value) => {
        setStatus(value as ExamsControllerFindAllStatus | undefined);
        setPage(1);
      },
    },
  ];

  function viewExam(exam: Exam) {
    setSelectedExam(exam);
    setEditAfterClose(false);
    setDetailsOpen(true);
  }

  function finishClosingDetails() {
    if (editAfterClose && selectedExam)
      router.push(`/exams/edit/${selectedExam.id}`);
    setSelectedExam(null);
    setEditAfterClose(false);
  }

  async function handleDelete() {
    if (!examToDelete || deleting) return;
    setDeleting(true);
    try {
      await removeExam({ id: examToDelete.id });
      setDeleteOpen(false);
      await refetch();
      setSuccessMessage("Exam deleted successfully.");
    } catch (caught) {
      setDeleteOpen(false);
      setErrorMessage(getErrorMessage(caught, "Unable to delete exam."));
    } finally {
      setDeleting(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      const result = await examsControllerFindAll({
        ...params,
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
          dayjs(exam.startDate).format("DD MMM YYYY"),
          dayjs(exam.endDate).format("DD MMM YYYY"),
          String(exam.subjects),
          exam.status,
        ]),
      ]);
    } catch {
      setErrorMessage("Unable to export exams. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  const columns: TableColumnsType<Exam> = [
    {
      title: "Exam",
      dataIndex: "name",
      key: "name",
      width: 220,
      render: (name) => <span className="font-bold text-dark">{name}</span>,
    },
    { title: "Classes", dataIndex: "classes", key: "classes", width: 160 },
    {
      title: "Dates",
      key: "dates",
      width: 230,
      render: (_, exam) => formatExamDates(exam),
    },
    { title: "Subjects", dataIndex: "subjects", key: "subjects", width: 100 },
    {
      title: "Status",
      key: "status",
      width: 170,
      render: (_, exam) => (
        <StatusBadge variant={examStatusVariants[exam.status]}>
          {exam.status}
        </StatusBadge>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 160,
      render: (_, exam) => (
        <ActionButtons
          actions={[
            {
              label: "View ",
              icon: LuEye,
              onClick: () => viewExam(exam),
            },
            ...(canEdit
              ? [
                  {
                    label: "Enter marks",
                    icon: LuFileText,
                    onClick: () =>
                      router.push(`/exams/marks?exam=${exam.id}`),
                  },
                  {
                    label: "Edit ",
                    icon: LuPencil,
                    onClick: () => router.push(`/exams/edit/${exam.id}`),
                  },
                ]
              : []),
            ...(canDelete
              ? [
                  {
                    label: "Delete ",
                    icon: LuTrash2,
                    danger: true,
                    onClick: () => {
                      setExamToDelete(exam);
                      setDeleteOpen(true);
                    },
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  const toolbarActions = examToolbarActions.flatMap<TableAction>((action) => {
    if (action.label === "Create exam") {
      return canCreate
        ? [{ ...action, onClick: () => router.push("/exams/create") }]
        : [];
    }
    if (action.label === "Results") {
      return [{ ...action, onClick: () => router.push("/exams/results") }];
    }
    if (action.label === "Export CSV") {
      return [
        {
          ...action,
          loading: exporting,
          onClick: () => void handleExport(),
        },
      ];
    }
    return [action];
  });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0">
        <PageHeader title="Exams & Results" />
      </div>

      {Boolean(error) && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <span>Unable to load exams.</span>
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
        columns={columns}
        data={rows}
        total={total}
        current={page}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        loading={isFetching}
        search={{
          placeholder: "Exam name",
          onChange: (value) => {
            setSearch(value);
            setPage(1);
          },
        }}
        searchValue={search}
        filterFields={filters}
        actions={toolbarActions}
      />

      {selectedExam && (
        <ExamDetailsDialog
          exam={selectedExam}
          open={detailsOpen}
          onClose={() => setDetailsOpen(false)}
          afterClose={finishClosingDetails}
          onEdit={() => {
            setEditAfterClose(true);
            setDetailsOpen(false);
          }}
        />
      )}
      {examToDelete && (
        <DeleteDialog
          open={deleteOpen}
          title="Delete exam?"
          message={`${examToDelete.name}, its date sheet and all entered marks will be removed. This cannot be undone.`}
          okText="Delete"
          onClose={() => setDeleteOpen(false)}
          onConfirm={() => void handleDelete()}
          confirmLoading={deleting}
          afterClose={() => setExamToDelete(null)}
        />
      )}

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
