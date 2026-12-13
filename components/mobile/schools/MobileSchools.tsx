"use client";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import dayjs from "dayjs";
import { LuChevronRight, LuPlus, LuTrash2 } from "react-icons/lu";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileConfirmDialog from "@/components/mobile/dialogs/MobileConfirmDialog";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobileAssignSubscriptionForm from "@/components/mobile/forms/MobileAssignSubscriptionForm";
import MobileSchoolForm from "@/components/mobile/forms/MobileSchoolForm";
import MobileIconButton from "@/components/mobile/ui/MobileIconButton";
import MobileList from "@/components/mobile/ui/MobileList";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import { DISPLAY_DATE } from "@/constants/date-formats";
import {
  usePlansControllerLookup,
  useSchoolsControllerFindAll,
  useSchoolsControllerForceRemove,
} from "@/app/api/endpoints";
import type { SchoolDto } from "@/app/api/schemas";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useTable } from "@/hooks/useTable";
import {
  subscriptionStatusLabel,
  subscriptionStatusVariant,
} from "@/utils/subscription";

type Feedback = {
  tone: "success" | "error";
  message: string;
};

type SchoolFilters = {
  status?: string;
  planId?: string;
};

const statusOptions = [
  { label: "Active", value: "true" },
  { label: "Inactive", value: "false" },
];

function mergeRows(current: SchoolDto[], incoming: SchoolDto[]) {
  const seen = new Set(current.map((school) => school.id));
  return [
    ...current,
    ...incoming.filter((school) => !seen.has(school.id)),
  ];
}

function SchoolCardBody({ school }: { school: SchoolDto }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-semibold text-dark">{school.name}</p>
        <StatusBadge variant={school.isActive ? "success" : "neutral"}>
          {school.isActive ? "Active" : "Inactive"}
        </StatusBadge>
      </div>
      <p className="mt-0.5 truncate text-xs text-gray">
        {school.email ?? "No email"} · {school.phone ?? "No phone"}
      </p>
      <div className="mt-1.5">
        {school.subscription ? (
          <StatusBadge
            variant={subscriptionStatusVariant(school.subscription.status)}
          >
            {school.subscription.planName}
          </StatusBadge>
        ) : (
          <StatusBadge variant="neutral">No plan</StatusBadge>
        )}
      </div>
    </div>
  );
}

export default function MobileSchools() {
  const { canCreate, canDelete, canEdit, canView } =
    useRolePermission("schools");
  const { canEdit: canAssignSubscription } =
    useRolePermission("subscriptions");

  const [rows, setRows] = useState<SchoolDto[]>([]);
  const [selectedSchool, setSelectedSchool] = useState<SchoolDto | null>(null);
  const [assignSchool, setAssignSchool] = useState<SchoolDto | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formSchoolId, setFormSchoolId] = useState<string | null>(null);
  const [schoolToDelete, setSchoolToDelete] = useState<SchoolDto | null>(null);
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
  } = useTable<SchoolFilters>({ pageSize: 10, debounceMs: 400 });

  const { data, isFetching, isError, refetch } = useSchoolsControllerFindAll({
    limit: pageSize,
    offset,
    searchKey: search || undefined,
    status: filters.status,
    planId: filters.planId,
  });
  const { data: plansResponse } = usePlansControllerLookup();
  const { mutateAsync: forceRemoveSchool, isPending: isDeleting } =
    useSchoolsControllerForceRemove();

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

  function openDetails(school: SchoolDto) {
    setSelectedSchool(school);
  }

  function openCreateForm() {
    setFormSchoolId(null);
    setFormOpen(true);
  }

  function openEditForm(school: SchoolDto) {
    setSelectedSchool(null);
    setFormSchoolId(school.id);
    setFormOpen(true);
  }

  function handleSaved(message: string) {
    setFormOpen(false);
    setFeedback({ tone: "success", message });
    refreshFromFirstPage();
  }

  async function confirmDelete() {
    if (!schoolToDelete || isDeleting) return;

    try {
      await forceRemoveSchool({ id: schoolToDelete.id });
      setSchoolToDelete(null);
      setSelectedSchool(null);
      setFeedback({
        tone: "success",
        message: `${schoolToDelete.name} and all its data were deleted.`,
      });
      refreshFromFirstPage();
    } catch (error) {
      const message = isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)?.message
        : undefined;
      setSchoolToDelete(null);
      setFeedback({
        tone: "error",
        message: message ?? "Unable to delete school. Please try again.",
      });
    }
  }

  return (
    <div className="flex flex-col gap-4 pb-20">
      <h1 className="text-lg font-bold text-dark">Schools</h1>

      <MobileList
        items={rows}
        rowKey={(school) => school.id}
        renderItem={(school) =>
          canView ? (
            <button
              type="button"
              aria-label={`View ${school.name}`}
              onClick={() => openDetails(school)}
              className="flex w-full items-center gap-2 rounded-lg border border-border bg-background p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:bg-foreground"
            >
              <SchoolCardBody school={school} />
              <LuChevronRight
                size={18}
                className="shrink-0 text-gray"
                aria-hidden="true"
              />
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-4">
              <SchoolCardBody school={school} />
            </div>
          )
        }
        search={{
          placeholder: "Search by name, email, or address",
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
            {
              name: "planId",
              label: "Plan",
              placeholder: "Any plan",
              options: (plansResponse?.data ?? []).map((plan) => ({
                label: plan.name,
                value: plan.id,
              })),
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
        emptyText="No schools found."
      />

      {canCreate && (
        <MobileIconButton
          variant="fab"
          label="Add school"
          onClick={openCreateForm}
        >
          <LuPlus size={24} aria-hidden="true" />
        </MobileIconButton>
      )}

      <MobileSheet
        open={selectedSchool !== null}
        onClose={() => setSelectedSchool(null)}
        title={selectedSchool?.name ?? "School details"}
      >
        {selectedSchool && (
          <dl className="grid grid-cols-1 gap-3 text-sm">
            <div>
              <dt className="text-xs text-gray">Email</dt>
              <dd className="mt-0.5 font-semibold text-dark">
                {selectedSchool.email ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Phone</dt>
              <dd className="mt-0.5 font-semibold text-dark">
                {selectedSchool.phone ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Address</dt>
              <dd className="mt-0.5 font-semibold text-dark">
                {selectedSchool.address ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Status</dt>
              <dd className="mt-0.5">
                <StatusBadge
                  variant={selectedSchool.isActive ? "success" : "neutral"}
                >
                  {selectedSchool.isActive ? "Active" : "Inactive"}
                </StatusBadge>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Plan</dt>
              <dd className="mt-0.5">
                {selectedSchool.subscription ? (
                  <span className="inline-flex flex-wrap items-center gap-2">
                    <StatusBadge
                      variant={subscriptionStatusVariant(
                        selectedSchool.subscription.status,
                      )}
                    >
                      {selectedSchool.subscription.planName}
                    </StatusBadge>
                    <span className="text-xs text-gray">
                      {subscriptionStatusLabel(
                        selectedSchool.subscription.status,
                      )}
                    </span>
                  </span>
                ) : (
                  <span className="text-gray">No plan</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Created</dt>
              <dd className="mt-0.5 font-semibold text-dark">
                {dayjs(selectedSchool.createdAt).format(DISPLAY_DATE)}
              </dd>
            </div>
          </dl>
        )}

        <div className="mt-4 flex flex-col gap-2">
          {canEdit && (
            <Button
              fullWidth
              onClick={() => {
                if (selectedSchool) openEditForm(selectedSchool);
              }}
            >
              Edit school
            </Button>
          )}
          {canAssignSubscription && (
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                if (!selectedSchool) return;
                setAssignSchool(selectedSchool);
                setSelectedSchool(null);
              }}
            >
              Change plan
            </Button>
          )}
          {canDelete && (
            <Button
              variant="secondary"
              fullWidth
              danger
              disabled={isDeleting}
              onClick={() => {
                if (selectedSchool) setSchoolToDelete(selectedSchool);
              }}
            >
              <LuTrash2 size={16} aria-hidden="true" />
              Delete
            </Button>
          )}
          {!canEdit && !canAssignSubscription && !canDelete && (
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setSelectedSchool(null)}
            >
              Close
            </Button>
          )}
        </div>
      </MobileSheet>

      <MobileSchoolForm
        open={formOpen}
        schoolId={formSchoolId}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />

      {assignSchool && (
        <MobileAssignSubscriptionForm
          school={assignSchool}
          onClose={() => setAssignSchool(null)}
          onAssigned={() => refetch()}
          onSuccess={(message) => {
            setAssignSchool(null);
            setFeedback({ tone: "success", message });
            if (page > 1) setPage(1);
          }}
        />
      )}

      <MobileConfirmDialog
        open={schoolToDelete !== null}
        title="Delete school and all its data?"
        description={
          schoolToDelete
            ? `This permanently deletes ${schoolToDelete.name} along with all of its users, teachers, students, classes, attendance, leaves, notifications and subscription history. This cannot be undone.`
            : "This permanently deletes the school and all of its data. This cannot be undone."
        }
        confirmText="Delete everything"
        cancelText="Keep school"
        danger
        confirmLoading={isDeleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => {
          if (!isDeleting) setSchoolToDelete(null);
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
