"use client";

import { useState } from "react";
import type { TableColumnsType } from "antd";
import { useRouter } from "next/navigation";
import { LuEye, LuPencil, LuTrash2 } from "react-icons/lu";
import FeeStructureDetailsDialog from "@/components/dialogs/FeeStructureDetailsDialog";
import ActionButtons from "@/components/shared/ActionButtons";
import DeleteDialog from "@/components/shared/DeleteDialog";
import ErrorDialog from "@/components/shared/ErrorDialog";
import PageHeader from "@/components/shared/PageHeader";
import SuccessDialog from "@/components/shared/SuccessDialog";
import StatusBadge from "@/components/ui/StatusBadge";
import Table from "@/components/ui/Table";
import { feeStructureStatusOptions } from "@/constants/fee-structure";
import { formatRupees } from "@/constants/fees";
import { useDebounce } from "@/hooks/useDebounce";
import { useRolePermission } from "@/hooks/useRolePermission";
import { exportCsv } from "@/utils/export-csv";
import {
  feeStructuresControllerFindAll,
  useAcademicYearsControllerLookup,
  useFeeStructuresControllerFindAll,
  useFeeStructuresControllerRemove,
} from "@/app/api/endpoints";
import type {
  FeeStructureDto,
  FeeStructuresControllerFindAllStatus,
} from "@/app/api/schemas";
import type { FilterField } from "@/types/table-toolbar";

const PAGE_SIZE = 10;

export default function FeeStructure() {
  const router = useRouter();
  const { canCreate, canEdit, canDelete } = useRolePermission("fee_structure");
  const { data: academicYearLookup } = useAcademicYearsControllerLookup();
  const academicYearOptions = (academicYearLookup?.data ?? []).map((item) => ({
    label: item.name,
    value: item.name,
  }));

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [page, setPage] = useState(1);
  const [academicYear, setAcademicYear] = useState<string>();
  const [status, setStatus] = useState<FeeStructuresControllerFindAllStatus>();

  const [selected, setSelected] = useState<FeeStructureDto | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);
  const [exporting, setExporting] = useState(false);

  const params = {
    search: debouncedSearch.trim() || undefined,
    academicYear,
    status,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  };

  const {
    data: response,
    isFetching,
    error,
    refetch,
  } = useFeeStructuresControllerFindAll(params);

  const { mutateAsync: removeStructure, isPending: isDeleting } =
    useFeeStructuresControllerRemove();

  const rows = response?.data ?? [];
  const total = response?.total ?? 0;

  const filters: FilterField[] = [
    {
      name: "academicYear",
      label: "Academic year",
      placeholder: "Any year",
      options: academicYearOptions,
      value: academicYear,
      onChange: (value) => {
        setAcademicYear(value);
        setPage(1);
      },
    },
    {
      name: "status",
      label: "Status",
      placeholder: "Any",
      options: feeStructureStatusOptions,
      value: status,
      onChange: (value) => {
        setStatus(value as FeeStructuresControllerFindAllStatus | undefined);
        setPage(1);
      },
    },
  ];

  async function handleExport() {
    setExporting(true);
    try {
      const result = await feeStructuresControllerFindAll({
        ...params,
        limit: 500,
        offset: 0,
      });
      exportCsv("fee-structures.csv", [
        [
          "Class",
          "Academic year",
          "Fee types",
          "Monthly total",
          "Yearly total",
          "One-time total",
          "Due day",
          "Late fine",
          "Status",
        ],
        ...result.data.map((row) => [
          row.className,
          row.academicYear,
          Array.from(
            new Set(row.feeHeads.map((head) => head.billingType)),
          ).join(" + "),
          String(row.monthlyTotal),
          String(row.yearlyTotal),
          String(row.oneTimeTotal),
          String(row.dueDay),
          String(row.lateFine),
          row.status,
        ]),
      ]);
    } catch {
      setFeedback({
        tone: "error",
        message: "Unable to export fee structures.",
      });
    } finally {
      setExporting(false);
    }
  }

  async function handleDelete() {
    if (!selected) return;
    try {
      await removeStructure({ id: selected.id });
      setDeleteOpen(false);
      setFeedback({
        tone: "success",
        message: `Fee structure for ${selected.className} deleted successfully.`,
      });
      void refetch();
    } catch {
      setDeleteOpen(false);
      setFeedback({
        tone: "error",
        message: "Unable to delete fee structure. Please try again.",
      });
    }
  }

  const columns: TableColumnsType<FeeStructureDto> = [
    {
      title: "Class",
      key: "className",
      width: 160,
      render: (_, row) => (
        <div>
          <p className="font-bold text-dark">{row.className}</p>
          <p className="text-sm text-gray">{row.academicYear}</p>
        </div>
      ),
    },
    {
      title: "Fee types",
      key: "feeTypes",
      width: 170,
      render: (_, row) => (
        <div className="flex flex-wrap gap-1">
          {Array.from(
            new Set(row.feeHeads.map((head) => head.billingType)),
          ).map((type) => (
            <StatusBadge key={type} variant="neutral">
              {type}
            </StatusBadge>
          ))}
        </div>
      ),
    },
    {
      title: "Totals",
      key: "monthlyTotal",
      width: 160,
      render: (_, row) => (
        <div>
          {row.monthlyTotal > 0 ? (
            <p className="font-bold text-dark">
              {formatRupees(row.monthlyTotal)}
              <span className="ml-1 text-xs font-normal text-gray">
                / month
              </span>
            </p>
          ) : (
            <p className="text-xs text-gray">No monthly fee</p>
          )}
          {row.yearlyTotal > 0 && (
            <p className="text-xs text-gray">
              Yearly {formatRupees(row.yearlyTotal)}
            </p>
          )}
          {row.oneTimeTotal > 0 && (
            <p className="text-xs text-gray">
              One-time {formatRupees(row.oneTimeTotal)}
            </p>
          )}
        </div>
      ),
    },
    {
      title: "Due day",
      dataIndex: "dueDay",
      key: "dueDay",
      width: 100,
      render: (value: number) => `Day ${value}`,
    },
    {
      title: "Late fine",
      key: "lateFine",
      width: 120,
      render: (_, row) => formatRupees(row.lateFine),
    },
    {
      title: "Status",
      key: "status",
      width: 120,
      render: (_, row) => (
        <StatusBadge variant={row.status === "Active" ? "success" : "neutral"}>
          {row.status}
        </StatusBadge>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 135,
      render: (_, row) => (
        <ActionButtons
          actions={[
            {
              label: `View ${row.className} fee structure`,
              icon: LuEye,
              onClick: () => {
                setSelected(row);
                setDetailsOpen(true);
              },
            },
            {
              label: `Edit ${row.className} fee structure`,
              icon: LuPencil,
              disabled: !canEdit,
              onClick: () => router.push(`/fee-structure/edit/${row.id}`),
            },
            {
              label: `Delete ${row.className} fee structure`,
              icon: LuTrash2,
              danger: true,
              disabled: !canDelete,
              onClick: () => {
                setSelected(row);
                setDeleteOpen(true);
              },
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0">
        <PageHeader title="Fee structure" />
      </div>

      {Boolean(error) && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <span>Unable to load fee structures.</span>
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
          placeholder: "Class name",
          onChange: (value) => {
            setSearch(value);
            setPage(1);
          },
        }}
        searchValue={search}
        filterFields={filters}
        actions={[
          {
            label: "Export CSV",
            variant: "secondary",
            loading: exporting,
            onClick: () => void handleExport(),
          },
          ...(canCreate
            ? [
                {
                  label: "Add fee structure",
                  onClick: () => router.push("/fee-structure/add"),
                },
              ]
            : []),
        ]}
      />

      <FeeStructureDetailsDialog
        structure={selected}
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        afterClose={() => setSelected(null)}
      />

      <DeleteDialog
        open={deleteOpen}
        title="Delete fee structure?"
        message={
          selected
            ? `The fee structure for ${selected.className} will be removed. Existing fee records keep their totals.`
            : "Delete this fee structure?"
        }
        description="This cannot be undone."
        confirmLoading={isDeleting}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void handleDelete()}
        afterClose={() => setSelected(null)}
      />

      <SuccessDialog
        open={feedback?.tone === "success"}
        message={feedback?.tone === "success" ? feedback.message : ""}
        onClose={() => setFeedback(null)}
      />
      <ErrorDialog
        open={feedback?.tone === "error"}
        message={feedback?.tone === "error" ? feedback.message : ""}
        onClose={() => setFeedback(null)}
      />
    </div>
  );
}
