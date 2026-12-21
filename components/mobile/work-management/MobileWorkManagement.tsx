"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Dayjs } from "dayjs";
import {
  LuChevronRight,
  LuPlus,
} from "react-icons/lu";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileConfirmDialog from "@/components/mobile/dialogs/MobileConfirmDialog";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobileWorkEntryDetailsSheet from "@/components/mobile/work-management/MobileWorkEntryDetailsSheet";
import MobileIconButton from "@/components/mobile/ui/MobileIconButton";
import MobileList from "@/components/mobile/ui/MobileList";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useTable } from "@/hooks/useTable";
import { useWorkSubjectOptions } from "@/hooks/useWorkSubjectOptions";
import {
  useWorkManagementControllerFindAll,
  useWorkManagementControllerRemove,
} from "@/app/api/endpoints";
import type { WorkEntryDto } from "@/app/api/schemas";
import {
  formatWorkDate,
  formatWorkSubjects,
  getWorkEntryErrorMessage,
  getWorkEntryTitle,
  getWorkTab,
  workEntryStatusOptions,
  workEntryTypeLabels,
  workTypeTabs,
  type WorkEntryStatusValue,
} from "@/lib/api/work-management";

type Feedback = {
  tone: "success" | "error";
  message: string;
};

type WorkMobileFilters = {
  classId?: string;
  subjectId?: string;
  status?: WorkEntryStatusValue;
  date?: Dayjs | null;
};

export default function MobileWorkManagement() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTab = getWorkTab(searchParams.get("tab"));
  const typeLabel = workEntryTypeLabels[activeTab.type];

  const { canCreate, canEdit, canDelete } =
    useRolePermission("work_management");

  const [detailsEntry, setDetailsEntry] = useState<WorkEntryDto | null>(null);
  const [deletingEntry, setDeletingEntry] = useState<WorkEntryDto | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [listResetSignal, setListResetSignal] = useState(0);

  const {
    page,
    pageSize,
    search,
    filters,
    setPage,
    setSearch,
    setFilters,
  } = useTable<WorkMobileFilters>({ pageSize: 10, debounceMs: 400 });

  const { options: classOptions } = useClassDropdown();
  const { options: subjectOptions } = useWorkSubjectOptions();

  const dateFilter = filters.date?.format("YYYY-MM-DD");

  const { data: response, isFetching, isError, refetch } =
    useWorkManagementControllerFindAll({
      type: activeTab.type,
      searchKey: search || undefined,
      classId: filters.classId,
      subjectId: filters.subjectId,
      status: filters.status,
      dateFrom: dateFilter,
      dateTo: dateFilter,
      limit: page * pageSize,
      offset: 0,
    });

  const { mutateAsync: removeEntry, isPending: isDeleting } =
    useWorkManagementControllerRemove();

  const entries = response?.data ?? [];
  const total = response?.total ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  function changeTab(key: string) {
    if (key === activeTab.key) return;
    const next = getWorkTab(key);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", next.key);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    setPage(1);
    setSearch("");
    setListResetSignal((signal) => signal + 1);
    setDetailsEntry(null);
  }

  function resetListing() {
    const hasActiveQuery =
      page > 1 ||
      search !== "" ||
      filters.classId !== undefined ||
      filters.subjectId !== undefined ||
      filters.status !== undefined ||
      Boolean(filters.date);

    setSearch("");
    setFilters({
      classId: undefined,
      subjectId: undefined,
      status: undefined,
      date: undefined,
    });
    setPage(1);
    setListResetSignal((signal) => signal + 1);

    if (!hasActiveQuery) void refetch();
  }

  async function handleDelete() {
    if (!deletingEntry) return;

    try {
      await removeEntry({ id: deletingEntry.id });
      setDeletingEntry(null);
      setFeedback({
        tone: "success",
        message: `${typeLabel} deleted successfully.`,
      });
      resetListing();
    } catch (error) {
      setDeletingEntry(null);
      setFeedback({
        tone: "error",
        message: getWorkEntryErrorMessage(
          error,
          `Unable to delete ${typeLabel.toLowerCase()}.`,
        ),
      });
    }
  }

  return (
    <div className="flex flex-col gap-4 pb-20">
      <h1 className="text-lg font-bold text-dark">Work management</h1>

      <div
        role="tablist"
        aria-label="Work type"
        className="grid grid-cols-3 gap-2"
      >
        {workTypeTabs.map((tab) => (
          <Button
            key={tab.key}
            variant={activeTab.key === tab.key ? "primary" : "secondary"}
            fullWidth
            ariaPressed={activeTab.key === tab.key}
            className="min-h-11! px-2! font-semibold"
            onClick={() => changeTab(tab.key)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <MobileList
        items={entries}
        rowKey={(entry) => entry.id}
        renderItem={(entry) => (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-3">
            <button
              type="button"
              aria-label={`View ${getWorkEntryTitle(entry.subjects)}`}
              onClick={() => setDetailsEntry(entry)}
              className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-dark">
                    {getWorkEntryTitle(entry.subjects)}
                  </p>
                  <span className="shrink-0 text-xs font-medium text-gray">
                    {formatWorkDate(entry.date)}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-gray">
                  {[
                    entry.class?.name,
                    entry.classSection?.name,
                    formatWorkSubjects(entry.subjects),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {(entry.status === "DRAFT" || entry.dueDate) && (
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-gray">
                    {entry.status === "DRAFT" && (
                      <StatusBadge variant="warning">Draft</StatusBadge>
                    )}
                    {entry.dueDate && (
                      <span className="shrink-0">
                        Due {formatWorkDate(entry.dueDate)}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <LuChevronRight
                size={18}
                className="shrink-0 text-gray"
                aria-hidden="true"
              />
            </button>
          </div>
        )}
        search={{
          placeholder: "Search work",
          onChange: setSearch,
        }}
        filters={{
          fields: [
            {
              name: "date",
              type: "date",
              label: "Date",
            },
            {
              name: "classId",
              label: "Class",
              placeholder: "All classes",
              options: classOptions,
            },
            {
              name: "subjectId",
              label: "Subject",
              placeholder: "All subjects",
              options: subjectOptions,
            },
            {
              name: "status",
              label: "Status",
              placeholder: "Any status",
              options: workEntryStatusOptions,
            },
          ],
          values: {
            date: filters.date,
            classId: filters.classId,
            subjectId: filters.subjectId,
            status: filters.status,
          },
          onApply: (next) =>
            setFilters({
              date: (next.date as Dayjs | null | undefined) ?? null,
              classId: next.classId || undefined,
              subjectId: next.subjectId || undefined,
              status: (next.status as WorkEntryStatusValue | undefined) || undefined,
            }),
        }}
        loading={isFetching && entries.length === 0 && !isError}
        loadingMore={isFetching && entries.length > 0}
        error={isError && entries.length === 0}
        onRetry={() => void refetch()}
        hasMore={page < lastPage && entries.length > 0}
        onLoadMore={() => setPage(page + 1)}
        resetSignal={listResetSignal}
        emptyText={`No ${typeLabel.toLowerCase()} entries found.`}
      />

      {canCreate && (
        <MobileIconButton
          variant="fab"
          label={`Add ${typeLabel.toLowerCase()}`}
          onClick={() =>
            router.push(`/work-management/add?type=${activeTab.type}`)
          }
        >
          <LuPlus size={24} aria-hidden="true" />
        </MobileIconButton>
      )}

      <MobileWorkEntryDetailsSheet
        open={detailsEntry !== null}
        entry={detailsEntry}
        canEdit={canEdit}
        canDelete={canDelete}
        onClose={() => setDetailsEntry(null)}
        onEdit={() => {
          const entry = detailsEntry;
          setDetailsEntry(null);
          if (entry) router.push(`/work-management/edit/${entry.id}`);
        }}
        onDelete={() => {
          const entry = detailsEntry;
          setDetailsEntry(null);
          if (!entry) return;
          setDeletingEntry(entry);
        }}
      />

      <MobileConfirmDialog
        open={deletingEntry !== null}
        title={`Delete ${typeLabel.toLowerCase()}?`}
        description={
          deletingEntry
            ? `"${getWorkEntryTitle(deletingEntry.subjects)}" will be removed from ${
                deletingEntry.class?.name ?? "the class"
              }${
                deletingEntry.classSection?.name
                  ? ` (${deletingEntry.classSection.name})`
                  : ""
              }. This cannot be undone.`
            : "Delete this entry?"
        }
        confirmText="Delete"
        cancelText="Cancel"
        danger
        confirmLoading={isDeleting}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeletingEntry(null)}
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
