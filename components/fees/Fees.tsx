"use client";

import { useState } from "react";
import dayjs from "dayjs";
import type { TableColumnsType } from "antd";
import { useRouter } from "next/navigation";
import { LuCreditCard, LuEye, LuPrinter } from "react-icons/lu";
import FeeDetailsDialog from "@/components/dialogs/FeeDetailsDialog";
import ActionButtons from "@/components/shared/ActionButtons";
import PageHeader from "@/components/shared/PageHeader";
import ErrorDialog from "@/components/shared/ErrorDialog";
import StatusBadge from "@/components/ui/StatusBadge";
import Table from "@/components/ui/Table";
import {
  feeOverallStatusLabel,
  feeStatusOptions,
  feeStatusVariants,
  formatPeriod,
} from "@/constants/fees";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useDebounce } from "@/hooks/useDebounce";
import { useRolePermission } from "@/hooks/useRolePermission";
import { exportCsv } from "@/utils/export-csv";
import {
  feesControllerFindAll,
  feesControllerFindGrouped,
  useFeesControllerFindAll,
  useFeesControllerFindGrouped,
} from "@/app/api/endpoints";
import type { FeeRowDto, FeesControllerFindAllStatus } from "@/app/api/schemas";
import type { FilterField } from "@/types/table-toolbar";

const PAGE_SIZE = 10;

export default function Fees() {
  const router = useRouter();
  const { canCreate } = useRolePermission("fees");
  const { options: classOptions } = useClassDropdown();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [page, setPage] = useState(1);
  const [period, setPeriod] = useState(() => dayjs());
  const [classId, setClassId] = useState<string>();
  const [status, setStatus] = useState<FeesControllerFindAllStatus>();

  const [selectedFee, setSelectedFee] = useState<{
    studentId: string;
    period: string;
  } | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const periodValue = period.format("YYYY-MM");

  const params = {
    period: periodValue,
    classId,
    status,
    search: debouncedSearch.trim() || undefined,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  };

  const {
    data: response,
    isFetching,
    error,
    refetch,
  } = useFeesControllerFindAll(params);

  const { data: feeDetail, isFetching: detailLoading } =
    useFeesControllerFindGrouped(
      {
        studentId: selectedFee?.studentId ?? "",
        period: selectedFee?.period ?? "",
      },
      { query: { enabled: selectedFee !== null } },
    );

  const rows = response?.data ?? [];
  const total = response?.total ?? 0;
  const selectedDetail = feeDetail?.data ?? null;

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
      type: "month",
      name: "period",
      label: "Month",
      value: period,
      onChange: (value) => {
        setPeriod(value ?? dayjs());
        setPage(1);
      },
    },
    {
      name: "status",
      label: "Status",
      placeholder: "Any",
      options: feeStatusOptions,
      value: status,
      onChange: (value) => {
        setStatus(value as FeesControllerFindAllStatus | undefined);
        setPage(1);
      },
    },
  ];

  async function handleExport() {
    setExporting(true);
    try {
      const result = await feesControllerFindAll({
        ...params,
        limit: 1000,
        offset: 0,
      });
      exportCsv(`fees-${periodValue}.csv`, [
        [
          "Student",
          "Roll",
          "Class",
          "Month",
          "Fee type",
          "Total",
          "Paid",
          "Discount",
          "Balance",
          "Status",
          "Student fees",
        ],
        ...result.data.map((row) => [
          row.studentName,
          row.roll,
          row.className,
          row.period,
          row.kind,
          String(row.total),
          String(row.paid),
          String(row.discount),
          String(row.balance),
          row.status,
          feeOverallStatusLabel(row.studentStatus),
        ]),
      ]);
    } catch {
      setFeedback("Unable to export fees. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  async function handlePrint(row: FeeRowDto) {
    try {
      const detail = await feesControllerFindGrouped({
        studentId: row.studentId,
        period: row.period,
      });
      const latest = detail.data.payments[0];
      if (!latest) {
        setFeedback("No payment has been recorded for this month yet.");
        return;
      }
      router.push(`/fees/receipt?paymentId=${latest.id}&print=1`);
    } catch {
      setFeedback("Unable to load the receipt. Please try again.");
    }
  }

  function openCollect(studentId: string) {
    router.push(`/fees/collect?studentId=${studentId}`);
  }

  const columns: TableColumnsType<FeeRowDto> = [
    {
      title: "Student",
      key: "student",
      width: 220,
      render: (_, row) => (
        <div className="flex items-center gap-3">
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success/10 font-bold text-primary"
            aria-hidden="true"
          >
            {row.studentName.charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-bold text-dark">{row.studentName}</p>
            <p className="text-sm text-gray">Roll {row.roll}</p>
          </div>
        </div>
      ),
    },
    {
      title: "Class",
      key: "className",
      width: 110,
      render: (_, row) =>
        row.sectionName
          ? `${row.className} (${row.sectionName})`
          : row.className,
    },
    {
      title: "Month",
      key: "period",
      width: 140,
      render: (_, row) => (
        <div>
          <p className="font-semibold text-dark">{formatPeriod(row.period)}</p>
          <p className="text-xs text-gray">{row.kind}</p>
        </div>
      ),
    },
    {
      title: "Status",
      key: "status",
      width: 120,
      render: (_, row) => (
        <StatusBadge variant={feeStatusVariants[row.status]}>
          {row.status}
        </StatusBadge>
      ),
    },
    {
      title: "Student fees",
      key: "studentStatus",
      width: 150,
      render: (_, row) => (
        <StatusBadge variant={feeStatusVariants[row.studentStatus]}>
          {feeOverallStatusLabel(row.studentStatus)}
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
              label: `View ${row.studentName}'s fee`,
              icon: LuEye,
              onClick: () => {
                setSelectedFee({
                  studentId: row.studentId,
                  period: row.period,
                });
                setDetailsOpen(true);
              },
            },
            {
              label: `Collect fee from ${row.studentName}`,
              icon: LuCreditCard,
              disabled: row.studentStatus === "Paid" || !canCreate,
              onClick: () => openCollect(row.studentId),
            },
            {
              label: `Print receipt for ${row.studentName}`,
              icon: LuPrinter,
              disabled: row.paid + row.discount <= 0,
              onClick: () => void handlePrint(row),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0">
        <PageHeader title="Fees" />
      </div>

      {Boolean(error) && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <span>Unable to load fees.</span>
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
          placeholder: "Student name or roll no.",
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
                  label: "Collect fee",
                  onClick: () => router.push("/fees/collect"),
                },
              ]
            : []),
        ]}
      />

      <FeeDetailsDialog
        fee={selectedDetail}
        open={detailsOpen}
        loading={detailLoading}
        canCollect={canCreate}
        onClose={() => setDetailsOpen(false)}
        onCollect={() => {
          if (!selectedDetail) return;
          setDetailsOpen(false);
          openCollect(selectedDetail.studentId);
        }}
        onPrintReceipt={(paymentId) => {
          setDetailsOpen(false);
          router.push(`/fees/receipt?paymentId=${paymentId}`);
        }}
        afterClose={() => setSelectedFee(null)}
      />

      <ErrorDialog
        open={feedback !== null}
        message={feedback ?? ""}
        onClose={() => setFeedback(null)}
      />
    </div>
  );
}
