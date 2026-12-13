"use client";

import { useState } from "react";
import dayjs from "dayjs";
import { useRouter } from "next/navigation";
import { LuCreditCard, LuPlus, LuPrinter } from "react-icons/lu";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobileIconButton from "@/components/mobile/ui/MobileIconButton";
import MobileList from "@/components/mobile/ui/MobileList";
import {
  feeOverallStatusLabel,
  feeStatusOptions,
  feeStatusVariants,
  formatPeriod,
  formatRupees,
} from "@/constants/fees";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useTable } from "@/hooks/useTable";
import { useRolePermission } from "@/hooks/useRolePermission";
import {
  feesControllerFindGrouped,
  useFeesControllerFindAll,
} from "@/app/api/endpoints";
import type {
  FeeRowDto,
  FeesControllerFindAllStatus,
} from "@/app/api/schemas";

type FeeFilters = {
  classId?: string;
  period?: string;
  status?: FeesControllerFindAllStatus;
};

const periodOptions = Array.from({ length: 12 }, (_, index) => {
  const month = dayjs().subtract(index, "month");
  return { label: formatPeriod(month.format("YYYY-MM")), value: month.format("YYYY-MM") };
});

function FeeCardBody({ fee }: { fee: FeeRowDto }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-semibold text-dark">
        {fee.studentName}
      </p>
      <p className="mt-0.5 truncate text-xs text-gray">
        Roll {fee.roll} · {fee.className}
        {fee.sectionName ? ` (${fee.sectionName})` : ""} ·{" "}
        {formatPeriod(fee.period)} · {fee.kind}
      </p>
      <p className="mt-1 text-xs text-gray">
        Total {formatRupees(fee.total)} · Paid{" "}
        {formatRupees(fee.paid + fee.discount)}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <StatusBadge variant={feeStatusVariants[fee.status]}>
          {fee.status}
        </StatusBadge>
        <StatusBadge variant={feeStatusVariants[fee.studentStatus]}>
          {feeOverallStatusLabel(fee.studentStatus)}
        </StatusBadge>
        <span className="text-sm font-bold text-dark">
          Balance {formatRupees(fee.balance)}
        </span>
      </div>
    </div>
  );
}

export default function MobileFees() {
  const router = useRouter();
  const [feedback, setFeedback] = useState<string | null>(null);

  const { canCreate } = useRolePermission("fees");
  const { options: classOptions } = useClassDropdown();

  const {
    page,
    pageSize,
    search,
    filters,
    setPage,
    setSearch,
    setFilters,
  } = useTable<FeeFilters>({
    pageSize: 10,
    debounceMs: 400,
    initialFilters: { period: dayjs().format("YYYY-MM") },
  });

  const { data: response, isFetching, isError, refetch } =
    useFeesControllerFindAll({
      period: filters.period,
      classId: filters.classId,
      status: filters.status,
      search: search || undefined,
      limit: page * pageSize,
      offset: 0,
    });

  const fees = response?.data ?? [];
  const total = response?.total ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  async function openReceipt(fee: FeeRowDto) {
    try {
      const detail = await feesControllerFindGrouped({
        studentId: fee.studentId,
        period: fee.period,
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

  return (
    <div className="flex flex-col gap-4 pb-20">
      <h1 className="text-lg font-bold text-dark">Fees</h1>

      <MobileList
        items={fees}
        rowKey={(fee) => fee.id}
        renderItem={(fee) => (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-4">
            <FeeCardBody fee={fee} />
            <div className="flex shrink-0 flex-col gap-1.5">
              {canCreate && fee.studentStatus !== "Paid" && (
                <MobileIconButton
                  variant="secondary"
                  label={`Collect fee from ${fee.studentName}`}
                  onClick={() =>
                    router.push(`/fees/collect?studentId=${fee.studentId}`)
                  }
                >
                  <LuCreditCard size={18} aria-hidden="true" />
                </MobileIconButton>
              )}
              {fee.paid + fee.discount > 0 && (
                <MobileIconButton
                  variant="secondary"
                  label={`Print receipt for ${fee.studentName}`}
                  onClick={() => void openReceipt(fee)}
                >
                  <LuPrinter size={18} aria-hidden="true" />
                </MobileIconButton>
              )}
            </div>
          </div>
        )}
        search={{
          placeholder: "Search student name or roll no.",
          onChange: setSearch,
        }}
        filters={{
          fields: [
            {
              name: "period",
              label: "Month",
              placeholder: "Current month",
              options: periodOptions,
            },
            {
              name: "classId",
              label: "Class",
              placeholder: "All classes",
              options: classOptions,
            },
            {
              name: "status",
              label: "Status",
              placeholder: "Any status",
              options: feeStatusOptions,
            },
          ],
          values: filters,
          onApply: setFilters,
        }}
        loading={isFetching && fees.length === 0 && !isError}
        loadingMore={isFetching && fees.length > 0}
        error={isError && fees.length === 0}
        onRetry={() => void refetch()}
        hasMore={page < lastPage && fees.length > 0}
        onLoadMore={() => setPage(page + 1)}
        emptyText="No fee records found for this month."
      />

      {canCreate && (
        <MobileIconButton
          variant="fab"
          label="Collect fee"
          onClick={() => router.push("/fees/collect")}
        >
          <LuPlus size={24} aria-hidden="true" />
        </MobileIconButton>
      )}

      <MobileFeedbackDialog
        open={feedback !== null}
        tone="error"
        message={feedback ?? ""}
        onClose={() => setFeedback(null)}
      />
    </div>
  );
}
