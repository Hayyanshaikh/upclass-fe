"use client";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { LuChevronRight, LuPlus, LuTrash2 } from "react-icons/lu";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileConfirmDialog from "@/components/mobile/dialogs/MobileConfirmDialog";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobileUserForm from "@/components/mobile/forms/MobileUserForm";
import MobileIconButton from "@/components/mobile/ui/MobileIconButton";
import MobileList from "@/components/mobile/ui/MobileList";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import {
  useUserControllerFindAll,
  useUserControllerRemove,
} from "@/app/api/endpoints";
import { userStatusVariants } from "@/constants/users";
import { useRoleDropdown } from "@/hooks/useRoleDropdown";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useTable } from "@/hooks/useTable";
import { userManipulator } from "@/lib/api/users";
import type { UserAccount } from "@/types/user-management";

type Feedback = {
  tone: "success" | "error";
  message: string;
};

type UserFilters = {
  role?: string;
};

function mergeRows(current: UserAccount[], incoming: UserAccount[]) {
  const seen = new Set(current.map((user) => user.id));
  return [...current, ...incoming.filter((user) => !seen.has(user.id))];
}

function UserCardBody({ user }: { user: UserAccount }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-semibold text-dark">{user.name}</p>
        <StatusBadge variant={userStatusVariants[user.isActive]}>
          {user.isActive}
        </StatusBadge>
      </div>
      <p className="mt-0.5 truncate text-xs text-gray">{user.email}</p>
      <div className="mt-1.5">
        <StatusBadge>{user.role}</StatusBadge>
      </div>
    </div>
  );
}

export default function MobileUsers() {
  const { canCreate, canDelete, canEdit, canView } =
    useRolePermission("users");
  const {
    options: roleOptions,
    isError: rolesError,
    isLoading: rolesLoading,
  } = useRoleDropdown();

  const [rows, setRows] = useState<UserAccount[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserAccount | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formUserId, setFormUserId] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserAccount | null>(null);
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
  } = useTable<UserFilters>({ pageSize: 10, debounceMs: 400 });

  const { data, isFetching, isError, refetch } = useUserControllerFindAll({
    limit: pageSize,
    offset,
    searchKey: search || undefined,
    role: filters.role,
  });
  const { mutateAsync: removeUser, isPending: isDeleting } =
    useUserControllerRemove();

  const responseData = data?.data;
  const total = data?.total ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    if (!responseData) return;
    const incoming = userManipulator(responseData);
    setRows((previous) =>
      page === 1 ? incoming : mergeRows(previous, incoming),
    );
  }, [responseData, page]);

  function refreshFromFirstPage() {
    if (page > 1) {
      setPage(1);
      return;
    }
    void refetch();
  }

  function openDetails(user: UserAccount) {
    setSelectedUser(user);
  }

  function openCreateForm() {
    setFormUserId(null);
    setFormOpen(true);
  }

  function openEditForm(user: UserAccount) {
    setSelectedUser(null);
    setFormUserId(user.id);
    setFormOpen(true);
  }

  function handleSaved(message: string) {
    setFormOpen(false);
    setFeedback({ tone: "success", message });
    refreshFromFirstPage();
  }

  async function confirmDelete() {
    if (!userToDelete || isDeleting) return;

    try {
      await removeUser({ id: userToDelete.id });
      setUserToDelete(null);
      setSelectedUser(null);
      setFeedback({
        tone: "success",
        message: `${userToDelete.name} was deleted.`,
      });
      refreshFromFirstPage();
    } catch (error) {
      const message = isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)?.message
        : undefined;
      setUserToDelete(null);
      setFeedback({
        tone: "error",
        message: message ?? "Unable to delete user. Please try again.",
      });
    }
  }

  const deleteDisabledReason = selectedUser?.isSystem
    ? "System users cannot be deleted"
    : undefined;

  return (
    <div className="flex flex-col gap-4 pb-20">
      <h1 className="text-lg font-bold text-dark">Users</h1>

      {rolesError && (
        <p className="rounded-md bg-secondary/20 px-3 py-2 text-xs font-semibold text-warning">
          Unable to load role options.
        </p>
      )}

      <MobileList
        items={rows}
        rowKey={(user) => user.id}
        renderItem={(user) =>
          canView ? (
            <button
              type="button"
              aria-label={`View ${user.name}`}
              onClick={() => openDetails(user)}
              className="flex w-full items-center gap-2 rounded-lg border border-border bg-background p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:bg-foreground"
            >
              <UserCardBody user={user} />
              <LuChevronRight
                size={18}
                className="shrink-0 text-gray"
                aria-hidden="true"
              />
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-4">
              <UserCardBody user={user} />
            </div>
          )
        }
        search={{
          placeholder: "Search by name",
          onChange: setSearch,
        }}
        filters={{
          fields: [
            {
              name: "role",
              label: "Role",
              placeholder: "Any role",
              options: roleOptions,
            },
          ],
          values: filters,
          onApply: setFilters,
        }}
        loading={(isFetching || rolesLoading) && rows.length === 0 && !isError}
        loadingMore={isFetching && rows.length > 0}
        error={isError && rows.length === 0}
        onRetry={() => void refetch()}
        hasMore={page < lastPage && rows.length > 0}
        onLoadMore={() => setPage(page + 1)}
        emptyText="No users found."
      />

      {canCreate && (
        <MobileIconButton variant="fab" label="Add user" onClick={openCreateForm}>
          <LuPlus size={24} aria-hidden="true" />
        </MobileIconButton>
      )}

      <MobileSheet
        open={selectedUser !== null}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.name ?? "User details"}
      >
        {selectedUser && (
          <dl className="grid grid-cols-1 gap-3 text-sm">
            <div>
              <dt className="text-xs text-gray">Email</dt>
              <dd className="mt-0.5 font-semibold text-dark">
                {selectedUser.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Role</dt>
              <dd className="mt-0.5 font-semibold text-dark">
                {selectedUser.role}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Status</dt>
              <dd className="mt-0.5">
                <StatusBadge
                  variant={userStatusVariants[selectedUser.isActive]}
                >
                  {selectedUser.isActive}
                </StatusBadge>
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
                if (selectedUser) setUserToDelete(selectedUser);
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
                if (selectedUser) openEditForm(selectedUser);
              }}
            >
              Edit user
            </Button>
          )}
          {!canEdit && !canDelete && (
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setSelectedUser(null)}
            >
              Close
            </Button>
          )}
        </div>
      </MobileSheet>

      <MobileUserForm
        open={formOpen}
        userId={formUserId}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />

      <MobileConfirmDialog
        open={userToDelete !== null}
        title="Remove user?"
        description={
          userToDelete
            ? `Remove ${userToDelete.name} from the user list? This permanently deletes the user account.`
            : "Remove this user?"
        }
        confirmText="Remove user"
        cancelText="Keep user"
        danger
        confirmLoading={isDeleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => {
          if (!isDeleting) setUserToDelete(null);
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
