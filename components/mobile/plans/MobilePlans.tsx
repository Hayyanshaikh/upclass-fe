"use client";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { LuPlus, LuTrash2 } from "react-icons/lu";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileConfirmDialog from "@/components/mobile/dialogs/MobileConfirmDialog";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobilePlanForm from "@/components/mobile/forms/MobilePlanForm";
import MobileIconButton from "@/components/mobile/ui/MobileIconButton";
import MobileList from "@/components/mobile/ui/MobileList";
import { billingCycleLabels } from "@/constants/plans";
import {
  usePlansControllerFindAll,
  usePlansControllerRemove,
} from "@/app/api/endpoints";
import type {
  PlanDataDto,
  PlansControllerFindAllParams,
} from "@/app/api/schemas";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useTable } from "@/hooks/useTable";

type Feedback = {
  tone: "success" | "error";
  message: string;
};

type PlanFilters = {
  status?: string;
};

const statusOptions = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
];

function mergeRows(current: PlanDataDto[], incoming: PlanDataDto[]) {
  const seen = new Set(current.map((plan) => plan.id));
  return [...current, ...incoming.filter((plan) => !seen.has(plan.id))];
}

function PlanCardBody({ plan }: { plan: PlanDataDto }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-semibold text-dark">{plan.name}</p>
        <StatusBadge variant={plan.isActive ? "success" : "neutral"}>
          {plan.isActive ? "Active" : "Inactive"}
        </StatusBadge>
      </div>
      <p className="mt-0.5 text-xs text-gray">
        Rs. {plan.price.toLocaleString("en-PK")} ·{" "}
        {billingCycleLabels[plan.billingCycle] ?? plan.billingCycle}
      </p>
      <p className="mt-0.5 text-xs text-gray">
        {plan.modules.length} {plan.modules.length === 1 ? "module" : "modules"}{" "}
        · {plan.schoolsCount.toLocaleString()}{" "}
        {plan.schoolsCount === 1 ? "school" : "schools"}
      </p>
    </div>
  );
}

export default function MobilePlans() {
  const { canCreate, canDelete, canEdit } = useRolePermission("plans");

  const [rows, setRows] = useState<PlanDataDto[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [formPlanId, setFormPlanId] = useState<string | null>(null);
  const [planToDelete, setPlanToDelete] = useState<PlanDataDto | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const {
    page,
    pageSize,
    offset,
    search,
    filters,
    setPage,
    setSearch,
    setFilters,
  } = useTable<PlanFilters>({ pageSize: 10, debounceMs: 400 });

  const { data, isFetching, isError, refetch } = usePlansControllerFindAll({
    limit: pageSize,
    offset,
    searchKey: search || undefined,
    status: filters.status as PlansControllerFindAllParams["status"],
  });
  const { mutateAsync: removePlan, isPending: isDeleting } =
    usePlansControllerRemove();

  const responseData = data?.data;
  const total = data?.total ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    if (!responseData) return;
    setRows((previous) =>
      page === 1 ? responseData : mergeRows(previous, responseData),
    );
  }, [responseData, page]);

  function refreshFromFirstPage() {
    if (page > 1) {
      setPage(1);
      return;
    }
    void refetch();
  }

  function openCreateForm() {
    setFormPlanId(null);
    setFormOpen(true);
  }

  function openEditForm(plan: PlanDataDto) {
    setFormPlanId(plan.id);
    setFormOpen(true);
  }

  function handleSaved(message: string) {
    setFormOpen(false);
    setFeedback({ tone: "success", message });
    refreshFromFirstPage();
  }

  async function confirmDelete() {
    if (!planToDelete || isDeleting) return;

    try {
      await removePlan({ id: planToDelete.id });
      setPlanToDelete(null);
      setFeedback({
        tone: "success",
        message: `${planToDelete.name} was deleted.`,
      });
      refreshFromFirstPage();
    } catch (error) {
      const message = isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)?.message
        : undefined;
      setPlanToDelete(null);
      setFeedback({
        tone: "error",
        message: message ?? "Unable to delete plan. Please try again.",
      });
    }
  }

  return (
    <div className="flex flex-col gap-4 pb-20">
      <h1 className="text-lg font-bold text-dark">Plans</h1>

      <MobileList
        items={rows}
        rowKey={(plan) => plan.id}
        renderItem={(plan) => (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-4">
            {canEdit ? (
              <button
                type="button"
                aria-label={`Edit ${plan.name}`}
                onClick={() => openEditForm(plan)}
                className="min-w-0 flex-1 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <PlanCardBody plan={plan} />
              </button>
            ) : (
              <div className="min-w-0 flex-1">
                <PlanCardBody plan={plan} />
              </div>
            )}
            {canDelete && (
              <MobileIconButton
                variant="danger"
                label={`Delete ${plan.name}`}
                onClick={() => setPlanToDelete(plan)}
              >
                <LuTrash2 size={18} aria-hidden="true" />
              </MobileIconButton>
            )}
          </div>
        )}
        search={{
          placeholder: "Search by plan name",
          onChange: setSearch,
        }}
        filters={{
          fields: [
            {
              name: "status",
              label: "Status",
              placeholder: "Any status",
              options: statusOptions,
            },
          ],
          values: filters,
          onApply: setFilters,
        }}
        loading={isFetching && rows.length === 0 && !isError}
        loadingMore={isFetching && rows.length > 0}
        error={isError && rows.length === 0}
        onRetry={() => void refetch()}
        hasMore={page < lastPage && rows.length > 0}
        onLoadMore={() => setPage(page + 1)}
        emptyText="No plans found."
      />

      {canCreate && (
        <MobileIconButton variant="fab" label="Add plan" onClick={openCreateForm}>
          <LuPlus size={24} aria-hidden="true" />
        </MobileIconButton>
      )}

      <MobilePlanForm
        open={formOpen}
        planId={formPlanId}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />

      <MobileConfirmDialog
        open={planToDelete !== null}
        title="Delete plan?"
        description={
          planToDelete
            ? `Remove ${planToDelete.name} from the plan list? Plans in use by schools or requests cannot be deleted.`
            : "Delete this plan?"
        }
        confirmText="Delete plan"
        cancelText="Keep plan"
        danger
        confirmLoading={isDeleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => {
          if (!isDeleting) setPlanToDelete(null);
        }}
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
