"use client";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import dayjs from "dayjs";
import { LuChevronRight, LuPlus, LuTrash2 } from "react-icons/lu";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileConfirmDialog from "@/components/mobile/dialogs/MobileConfirmDialog";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobileRoleForm from "@/components/mobile/forms/MobileRoleForm";
import MobileIconButton from "@/components/mobile/ui/MobileIconButton";
import MobileList from "@/components/mobile/ui/MobileList";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import { DISPLAY_DATE } from "@/constants/date-formats";
import { roleTypeOptions } from "@/constants/roles";
import {
  useRolesControllerFindAll,
  useRolesControllerRemove,
} from "@/app/api/endpoints";
import {
  RoleListItemDtoType,
  type RoleListItemDto,
} from "@/app/api/schemas";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useTable } from "@/hooks/useTable";

type Feedback = {
  tone: "success" | "error";
  message: string;
};

type RoleFilters = {
  type?: RoleListItemDto["type"];
};

function mergeRows(current: RoleListItemDto[], incoming: RoleListItemDto[]) {
  const seen = new Set(current.map((role) => role.id));
  return [...current, ...incoming.filter((role) => !seen.has(role.id))];
}

function RoleCardBody({ role }: { role: RoleListItemDto }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-semibold text-dark">{role.name}</p>
        <StatusBadge
          variant={
            role.type === RoleListItemDtoType.CUSTOM ? "success" : "neutral"
          }
        >
          {role.type === RoleListItemDtoType.SYSTEM_ROLE ? "System role" : "Custom"}
        </StatusBadge>
      </div>
      <p className="mt-0.5 truncate text-xs text-gray">
        {role.description || "—"}
      </p>
      <p className="mt-0.5 text-xs text-gray">
        {role.users.toLocaleString()} {role.users === 1 ? "user" : "users"}
      </p>
    </div>
  );
}

export default function MobileRoles() {
  const { canCreate, canDelete, canEdit } = useRolePermission("roles");

  const [rows, setRows] = useState<RoleListItemDto[]>([]);
  const [selectedRole, setSelectedRole] = useState<RoleListItemDto | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formRoleId, setFormRoleId] = useState<string | null>(null);
  const [roleToDelete, setRoleToDelete] = useState<RoleListItemDto | null>(null);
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
  } = useTable<RoleFilters>({ pageSize: 10, debounceMs: 400 });

  const { data, isFetching, isError, refetch } = useRolesControllerFindAll({
    limit: pageSize,
    offset,
    searchKey: search || undefined,
    type: filters.type,
  });
  const { mutateAsync: removeRole, isPending: isDeleting } =
    useRolesControllerRemove();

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
    setFormRoleId(null);
    setFormOpen(true);
  }

  function openEditForm(role: RoleListItemDto) {
    setSelectedRole(null);
    setFormRoleId(role.id);
    setFormOpen(true);
  }

  function handleSaved(message: string) {
    setFormOpen(false);
    setFeedback({ tone: "success", message });
    refreshFromFirstPage();
  }

  async function confirmDelete() {
    if (!roleToDelete || isDeleting) return;

    try {
      await removeRole({ id: roleToDelete.id });
      setRoleToDelete(null);
      setSelectedRole(null);
      setFeedback({
        tone: "success",
        message: `${roleToDelete.name} was deleted.`,
      });
      refreshFromFirstPage();
    } catch (error) {
      const message = isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)?.message
        : undefined;
      setRoleToDelete(null);
      setFeedback({
        tone: "error",
        message: message ?? "Unable to delete role. Please try again.",
      });
    }
  }

  const deleteDisabledReason = selectedRole
    ? selectedRole.type === RoleListItemDtoType.SYSTEM_ROLE
      ? "System roles cannot be deleted"
      : selectedRole.users > 0
        ? "Remove assigned users before deleting this role"
        : undefined
    : undefined;

  return (
    <div className="flex flex-col gap-4 pb-20">
      <h1 className="text-lg font-bold text-dark">Roles</h1>

      <MobileList
        items={rows}
        rowKey={(role) => role.id}
        renderItem={(role) => (
          <button
            type="button"
            aria-label={`View ${role.name}`}
            onClick={() => setSelectedRole(role)}
            className="flex w-full items-center gap-2 rounded-lg border border-border bg-background p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:bg-foreground"
          >
            <RoleCardBody role={role} />
            <LuChevronRight
              size={18}
              className="shrink-0 text-gray"
              aria-hidden="true"
            />
          </button>
        )}
        search={{
          placeholder: "Search by role name",
          onChange: setSearch,
        }}
        filters={{
          fields: [
            {
              name: "type",
              label: "Type",
              placeholder: "Any type",
              options: roleTypeOptions,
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
        emptyText="No roles found."
      />

      {canCreate && (
        <MobileIconButton variant="fab" label="Add role" onClick={openCreateForm}>
          <LuPlus size={24} aria-hidden="true" />
        </MobileIconButton>
      )}

      <MobileSheet
        open={selectedRole !== null}
        onClose={() => setSelectedRole(null)}
        title={selectedRole?.name ?? "Role details"}
      >
        {selectedRole && (
          <dl className="grid grid-cols-1 gap-3 text-sm">
            <div>
              <dt className="text-xs text-gray">Description</dt>
              <dd className="mt-0.5 font-semibold text-dark">
                {selectedRole.description || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Type</dt>
              <dd className="mt-0.5">
                <StatusBadge
                  variant={
                    selectedRole.type === RoleListItemDtoType.CUSTOM
                      ? "success"
                      : "neutral"
                  }
                >
                  {selectedRole.type === RoleListItemDtoType.SYSTEM_ROLE
                    ? "System role"
                    : "Custom"}
                </StatusBadge>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Users</dt>
              <dd className="mt-0.5 font-semibold text-dark">
                {selectedRole.users.toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Slug</dt>
              <dd className="mt-0.5 font-semibold text-dark">
                {selectedRole.slug}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Created</dt>
              <dd className="mt-0.5 font-semibold text-dark">
                {dayjs(selectedRole.createdAt).format(DISPLAY_DATE)}
              </dd>
            </div>
            {canDelete && deleteDisabledReason && (
              <p className="text-xs text-gray">{deleteDisabledReason}</p>
            )}
          </dl>
        )}

        <div className="mt-4 flex gap-2">
          {canDelete && (
            <Button
              variant="secondary"
              fullWidth
              danger
              disabled={isDeleting || Boolean(deleteDisabledReason)}
              onClick={() => {
                if (selectedRole) setRoleToDelete(selectedRole);
              }}
            >
              <LuTrash2 size={16} aria-hidden="true" />
              Delete
            </Button>
          )}
          {canEdit && (
            <Button
              fullWidth
              onClick={() => {
                if (selectedRole) openEditForm(selectedRole);
              }}
            >
              Edit role
            </Button>
          )}
          {!canEdit && !canDelete && (
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setSelectedRole(null)}
            >
              Close
            </Button>
          )}
        </div>
      </MobileSheet>

      <MobileRoleForm
        open={formOpen}
        roleId={formRoleId}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />

      <MobileConfirmDialog
        open={roleToDelete !== null}
        title="Delete role?"
        description={
          roleToDelete
            ? `Remove ${roleToDelete.name} from the role list? This permanently deletes the role.`
            : "Delete this role?"
        }
        confirmText="Delete role"
        cancelText="Keep role"
        danger
        confirmLoading={isDeleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => {
          if (!isDeleting) setRoleToDelete(null);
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
