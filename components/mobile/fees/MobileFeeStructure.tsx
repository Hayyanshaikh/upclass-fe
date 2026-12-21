"use client";

import { useState } from "react";
import { isAxiosError } from "axios";
import { LuChevronRight, LuPlus, LuTrash2 } from "react-icons/lu";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileConfirmDialog from "@/components/mobile/dialogs/MobileConfirmDialog";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobileFeeStructureDetailsSheet from "@/components/mobile/fees/MobileFeeStructureDetailsSheet";
import MobileFeeStructureForm from "@/components/mobile/forms/MobileFeeStructureForm";
import MobileIconButton from "@/components/mobile/ui/MobileIconButton";
import MobileList from "@/components/mobile/ui/MobileList";
import {
  feeHeadTypeLabel,
  feeStructureStatusOptions,
} from "@/constants/fee-structure";
import { formatRupees } from "@/constants/fees";
import { useTable } from "@/hooks/useTable";
import { useRolePermission } from "@/hooks/useRolePermission";
import {
  useAcademicYearsControllerLookup,
  useFeeStructuresControllerFindAll,
  useFeeStructuresControllerRemove,
} from "@/app/api/endpoints";
import type {
  FeeStructureDto,
  FeeStructuresControllerFindAllStatus,
} from "@/app/api/schemas";

type Feedback = {
  tone: "success" | "error";
  message: string;
};

type FeeStructureFilters = {
  academicYear?: string;
  status?: FeeStructuresControllerFindAllStatus;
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

function StructureCardBody({ structure }: { structure: FeeStructureDto }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-semibold text-dark">
        {structure.className}
      </p>
      <p className="mt-0.5 truncate text-xs text-gray">
        {structure.academicYear} · {feeHeadTypeLabel(structure.feeHeads)} · Day{" "}
        {structure.dueDay} · Fine {formatRupees(structure.lateFine)}
      </p>
      {structure.monthlyTotal > 0 ? (
        <p className="mt-1 text-sm font-bold text-dark">
          {formatRupees(structure.monthlyTotal)}
          <span className="ml-1 text-xs font-normal text-gray">/ month</span>
        </p>
      ) : (
        <p className="mt-1 text-xs text-gray">No monthly fee</p>
      )}
      {(structure.yearlyTotal > 0 || structure.oneTimeTotal > 0) && (
        <p className="text-xs text-gray">
          {structure.yearlyTotal > 0
            ? `Yearly ${formatRupees(structure.yearlyTotal)}`
            : ""}
          {structure.yearlyTotal > 0 && structure.oneTimeTotal > 0
            ? " · "
            : ""}
          {structure.oneTimeTotal > 0
            ? `One-time ${formatRupees(structure.oneTimeTotal)}`
            : ""}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <StatusBadge
          variant={structure.status === "Active" ? "success" : "neutral"}
        >
          {structure.status}
        </StatusBadge>
        <StatusBadge variant="neutral">
          {structure.feeHeads.length} fee heads
        </StatusBadge>
      </div>
    </div>
  );
}

export default function MobileFeeStructure() {
  const [detailsStructure, setDetailsStructure] =
    useState<FeeStructureDto | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingStructure, setEditingStructure] = useState<
    FeeStructureDto | undefined
  >();
  const [deleting, setDeleting] = useState<FeeStructureDto | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [listResetSignal, setListResetSignal] = useState(0);

  const { canCreate, canDelete, canEdit } =
    useRolePermission("fee_structure");
  const { data: academicYearLookup } = useAcademicYearsControllerLookup();

  const academicYearOptions = (academicYearLookup?.data ?? []).map((item) => ({
    label: item.name,
    value: item.name,
  }));

  const {
    page,
    pageSize,
    search,
    filters,
    setPage,
    setSearch,
    setFilters,
  } = useTable<FeeStructureFilters>({ pageSize: 10, debounceMs: 400 });

  const { data: response, isFetching, isError, refetch } =
    useFeeStructuresControllerFindAll({
      search: search || undefined,
      academicYear: filters.academicYear,
      status: filters.status,
      limit: page * pageSize,
      offset: 0,
    });

  const { mutateAsync: removeStructure, isPending: isDeleting } =
    useFeeStructuresControllerRemove();

  const structures = response?.data ?? [];
  const total = response?.total ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  function resetListing() {
    const hasActiveQuery =
      page > 1 ||
      search !== "" ||
      filters.academicYear !== undefined ||
      filters.status !== undefined;

    setSearch("");
    setFilters({ academicYear: undefined, status: undefined });
    setPage(1);
    setListResetSignal((signal) => signal + 1);

    if (!hasActiveQuery) void refetch();
  }

  async function handleSaved(message: string) {
    const wasCreating = !editingStructure;
    setFormOpen(false);
    setEditingStructure(undefined);
    if (wasCreating && page > 1) {
      setPage(1);
    }
    await refetch();
    setFeedback({ tone: "success", message });
  }

  async function handleDelete() {
    if (!deleting) return;

    try {
      await removeStructure({ id: deleting.id });
      setDeleting(null);
      setFeedback({
        tone: "success",
        message: `Fee structure for ${deleting.className} deleted successfully.`,
      });
      resetListing();
    } catch (error) {
      setDeleting(null);
      setFeedback({
        tone: "error",
        message: getErrorMessage(error, "Unable to delete fee structure."),
      });
    }
  }

  return (
    <div className="flex flex-col gap-4 pb-20">
      <h1 className="text-lg font-bold text-dark">Fee structure</h1>

      <MobileList
        items={structures}
        rowKey={(structure) => structure.id}
        renderItem={(structure) => (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-4">
            <button
              type="button"
              aria-label={`View ${structure.className} fee structure`}
              onClick={() => setDetailsStructure(structure)}
              className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <StructureCardBody structure={structure} />
              <LuChevronRight
                size={18}
                className="shrink-0 text-gray"
                aria-hidden="true"
              />
            </button>
            {canDelete && (
              <MobileIconButton
                variant="danger"
                label={`Delete ${structure.className} fee structure`}
                onClick={() => setDeleting(structure)}
              >
                <LuTrash2 size={18} aria-hidden="true" />
              </MobileIconButton>
            )}
          </div>
        )}
        search={{
          placeholder: "Search class name",
          onChange: setSearch,
        }}
        filters={{
          fields: [
            {
              name: "academicYear",
              label: "Academic year",
              placeholder: "Any year",
              options: academicYearOptions,
            },
            {
              name: "status",
              label: "Status",
              placeholder: "Any status",
              options: feeStructureStatusOptions,
            },
          ],
          values: filters,
          onApply: setFilters,
        }}
        loading={isFetching && structures.length === 0 && !isError}
        loadingMore={isFetching && structures.length > 0}
        error={isError && structures.length === 0}
        onRetry={() => void refetch()}
        hasMore={page < lastPage && structures.length > 0}
        onLoadMore={() => setPage(page + 1)}
        resetSignal={listResetSignal}
        emptyText="No fee structures found."
      />

      {canCreate && (
        <MobileIconButton
          variant="fab"
          label="Add fee structure"
          onClick={() => {
            setEditingStructure(undefined);
            setFormOpen(true);
          }}
        >
          <LuPlus size={24} aria-hidden="true" />
        </MobileIconButton>
      )}

      <MobileFeeStructureDetailsSheet
        open={detailsStructure !== null}
        structure={detailsStructure}
        canEdit={canEdit}
        onClose={() => setDetailsStructure(null)}
        onEdit={() => {
          const structure = detailsStructure;
          setDetailsStructure(null);
          if (!structure) return;
          setEditingStructure(structure);
          setFormOpen(true);
        }}
      />

      <MobileFeeStructureForm
        open={formOpen}
        structure={editingStructure}
        onClose={() => {
          setFormOpen(false);
          setEditingStructure(undefined);
        }}
        onSaved={handleSaved}
      />

      <MobileConfirmDialog
        open={deleting !== null}
        title="Delete fee structure?"
        description={
          deleting
            ? `The fee structure for ${deleting.className} will be removed. Existing fee records keep their totals.`
            : "Delete this fee structure?"
        }
        confirmText="Delete"
        cancelText="Cancel"
        danger
        confirmLoading={isDeleting}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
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
