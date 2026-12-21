"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import { LuSearch } from "react-icons/lu";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Switch from "@/components/ui/Switch";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import {
  usePermissionsControllerFindAll,
  useRolesControllerCreate,
  useRolesControllerFindOne,
  useRolesControllerUpdate,
  useUserControllerFindAll,
  useUserControllerUpdate,
} from "@/app/api/endpoints";
import { RoleDetailDataDtoType } from "@/app/api/schemas";
import type {
  CreateRoleDto,
  LoginResponseUserDto,
  PermissionDataDto,
  UpdateRoleDto,
} from "@/app/api/schemas";
import { useRoleDropdown } from "@/hooks/useRoleDropdown";
import { useSchoolSubscription } from "@/hooks/useSchoolSubscription";
import type { RoleFormValues } from "@/types/role";
import { isModuleIncluded } from "@/utils/subscription-access";

type MobileRoleFormProps = {
  open: boolean;
  roleId?: string | null;
  onClose: () => void;
  onSaved: (message: string) => void;
};

type PermissionGroup = {
  name: string;
  modules: { name: string; permissions: PermissionDataDto[] }[];
};

type MoveFormValues = {
  targetRoleId: string;
};

function slugFromName(name: string) {
  return name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80)
    .replace(/_+$/g, "");
}

function groupPermissions(permissions: PermissionDataDto[]): PermissionGroup[] {
  const groups = new Map<string, Map<string, PermissionDataDto[]>>();

  for (const permission of permissions) {
    let modules = groups.get(permission.group);
    if (!modules) {
      modules = new Map();
      groups.set(permission.group, modules);
    }

    const actions = modules.get(permission.module) ?? [];
    actions.push(permission);
    modules.set(permission.module, actions);
  }

  return Array.from(groups, ([name, modules]) => ({
    name,
    modules: Array.from(modules, ([moduleName, modulePermissions]) => ({
      name: moduleName,
      permissions: modulePermissions,
    })),
  }));
}

function collectPermissionKeys(groups: PermissionGroup[]) {
  return groups.flatMap((group) =>
    group.modules.flatMap((module) =>
      module.permissions.map((permission) => permission.key),
    ),
  );
}

export default function MobileRoleForm({
  open,
  roleId,
  onClose,
  onSaved,
}: MobileRoleFormProps) {
  const [form] = Form.useForm<RoleFormValues>();
  const [moveForm] = Form.useForm<MoveFormValues>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [permissionKeys, setPermissionKeys] = useState<string[]>([]);
  const [permissionSearch, setPermissionSearch] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});
  const [movingUser, setMovingUser] = useState<LoginResponseUserDto | null>(
    null,
  );
  const [moveError, setMoveError] = useState<string | null>(null);

  const isEditing = Boolean(roleId);
  const { user, modules } = useSchoolSubscription();
  const isPlatformUser = !user?.school?.id;

  const {
    data: detail,
    isLoading: isDetailLoading,
    isError: detailIsError,
    refetch: refetchDetail,
  } = useRolesControllerFindOne(roleId ?? "", {
    query: { enabled: open && isEditing, refetchOnMount: "always" },
  });
  const {
    data: permissionResponse,
    isLoading: isLoadingPermissions,
    error: permissionsError,
    refetch: refetchPermissions,
  } = usePermissionsControllerFindAll({
    query: { enabled: open && isEditing },
  });
  const {
    data: assignedResponse,
    isLoading: isLoadingAssigned,
    error: assignedError,
    refetch: refetchAssigned,
  } = useUserControllerFindAll(
    { role: roleId ?? undefined },
    { query: { enabled: open && isEditing } },
  );
  const { options: roleMoveOptions, isLoading: isLoadingRoles } =
    useRoleDropdown();

  const { mutateAsync: createRole, isPending: isCreating } =
    useRolesControllerCreate();
  const { mutateAsync: updateRole, isPending: isUpdating } =
    useRolesControllerUpdate();
  const { mutateAsync: updateUser, isPending: isReassigning } =
    useUserControllerUpdate();
  const isPending = isCreating || isUpdating;

  const role = detail?.data;
  const isSystemRole = role?.type === RoleDetailDataDtoType.SYSTEM_ROLE;
  const permissionsUnavailable =
    isEditing && (isLoadingPermissions || Boolean(permissionsError));

  const visiblePermissions = (permissionResponse?.data ?? []).filter(
    (permission) => {
      if (isPlatformUser) return true;

      const moduleKey = permission.key.split(".")[0];

      if (moduleKey === "subscriptions") {
        return true;
      }

      return isModuleIncluded(moduleKey, modules);
    },
  );

  const groups = groupPermissions(visiblePermissions);
  const term = permissionSearch.trim().toLowerCase();
  const filteredGroups = groups
    .map((group) => ({
      ...group,
      modules: group.modules.filter((module) =>
        module.name.toLowerCase().includes(term),
      ),
    }))
    .filter((group) => group.modules.length > 0);
  const visibleKeys = collectPermissionKeys(filteredGroups);
  const allVisibleSelected =
    visibleKeys.length > 0 &&
    visibleKeys.every((key) => permissionKeys.includes(key));
  const allGroupsCollapsed =
    filteredGroups.length > 0 &&
    filteredGroups.every((group) => collapsedGroups[group.name]);

  const assignedUsers = assignedResponse?.data ?? [];
  const assignedTotal = assignedResponse?.total ?? 0;
  const moveRoleOptions = roleMoveOptions.filter(
    (option) => option.value !== roleId,
  );

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    setPermissionSearch("");
    setCollapsedGroups({});
    setMovingUser(null);
    setMoveError(null);
    setPermissionKeys([]);
    form.resetFields();
    moveForm.resetFields();
  }, [open, roleId, form, moveForm]);

  useEffect(() => {
    if (!open || !role) return;
    form.setFieldsValue({
      name: role.name,
      description: role.description ?? "",
    });
    setPermissionKeys(role.permissionKeys);
  }, [open, role, form]);

  function handleClose() {
    if (isPending || isReassigning) return;
    onClose();
  }

  function setKeysSelection(keys: string[], selected: boolean) {
    if (selected) {
      const missingKeys = keys.filter((key) => !permissionKeys.includes(key));
      if (missingKeys.length > 0) {
        setPermissionKeys([...permissionKeys, ...missingKeys]);
      }
      return;
    }

    const keysToRemove = new Set(keys);
    setPermissionKeys(
      permissionKeys.filter((key) => !keysToRemove.has(key)),
    );
  }

  function togglePermission(key: string) {
    setPermissionKeys(
      permissionKeys.includes(key)
        ? permissionKeys.filter((permissionKey) => permissionKey !== key)
        : [...permissionKeys, key],
    );
  }

  async function handleSubmit(values: RoleFormValues) {
    if (isPending || isReassigning || permissionsUnavailable) return;

    const name = isSystemRole && role ? role.name : values.name.trim();
    const description = values.description?.trim() ?? "";
    setSubmitError(null);

    try {
      if (isEditing && roleId) {
        const data: UpdateRoleDto = { name, description, permissionKeys };
        await updateRole({ id: roleId, data });
        onSaved("Role updated successfully.");
      } else {
        const slug = slugFromName(name);
        if (!slug) {
          form.setFields([
            {
              name: "name",
              errors: ["Use letters or numbers in the role name."],
            },
          ]);
          return;
        }
        const data: CreateRoleDto = { name, slug, description };
        await createRole({ data });
        onSaved("Role added successfully.");
      }
    } catch (error) {
      const message = isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)?.message
        : undefined;
      if (isAxiosError(error) && error.response?.status === 409) {
        setSubmitError(message ?? "A role with this name already exists.");
        form.setFields([
          {
            name: "name",
            errors: [message ?? "A role with this name already exists."],
          },
        ]);
        return;
      }
      setSubmitError(
        message ?? `Unable to ${isEditing ? "update" : "add"} role.`,
      );
    }
  }

  async function handleMoveUser(values: MoveFormValues) {
    if (!movingUser || isReassigning) return;

    setMoveError(null);
    try {
      await updateUser({
        id: movingUser.id,
        data: { roleId: values.targetRoleId },
      });
      setMovingUser(null);
      moveForm.resetFields();
      void refetchAssigned();
    } catch (error) {
      const message = isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)?.message
        : undefined;
      setMoveError(message ?? "Unable to change the user's role.");
    }
  }

  const showForm =
    !isEditing || (!isDetailLoading && !detailIsError && Boolean(role));

  return (
    <>
      <MobileSheet
        open={open}
        onClose={handleClose}
        title={isEditing ? "Edit role" : "Add role"}
        forceRender
      >
        <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4">
          {isEditing && isDetailLoading ? (
            <div className="flex flex-col gap-3" aria-hidden="true">
              <div className="h-16 animate-pulse rounded bg-foreground" />
              <div className="h-16 animate-pulse rounded bg-foreground" />
            </div>
          ) : isEditing && detailIsError ? (
            <div className="flex items-center justify-between gap-3 rounded-md bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">
              <span>Unable to load this role.</span>
              <Button variant="link" onClick={() => void refetchDetail()}>
                Retry
              </Button>
            </div>
          ) : showForm ? (
            <Form
              form={form}
              layout="vertical"
              initialValues={{
                name: role?.name,
                description: role?.description ?? "",
              }}
              requiredMark={false}
              onFinish={(values) => void handleSubmit(values)}
              className="flex flex-col gap-4 [&_.ant-form-item]:mb-0"
            >
              <Input
                name="name"
                label="Role name"
                placeholder="Enter role name"
                readOnly={isSystemRole}
                isRequird
                rules={[
                  { whitespace: true, message: "Enter a role name." },
                  {
                    max: 80,
                    message: "Role name must be 80 characters or less.",
                  },
                ]}
              />
              <Input
                name="description"
                label="Description"
                placeholder="Describe this role"
                rules={[
                  {
                    max: 500,
                    message: "Description must be 500 characters or less.",
                  },
                ]}
              />

              {role && (
                <section className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-dark">
                      Assigned users
                    </h3>
                    <span className="text-xs font-semibold text-gray">
                      {assignedTotal} {assignedTotal === 1 ? "user" : "users"}
                    </span>
                  </div>
                  {isLoadingAssigned ? (
                    <div className="h-12 animate-pulse rounded bg-foreground" aria-hidden="true" />
                  ) : assignedError ? (
                    <div className="flex items-center justify-between gap-3 rounded-md bg-danger/10 px-3 py-2 text-xs font-semibold text-danger">
                      <span>Unable to load assigned users.</span>
                      <Button
                        variant="link"
                        onClick={() => void refetchAssigned()}
                      >
                        Retry
                      </Button>
                    </div>
                  ) : assignedUsers.length === 0 ? (
                    <p className="text-sm text-gray">
                      No users have this role yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border rounded-lg border border-border">
                      {assignedUsers.map((assignedUser) => (
                        <li
                          key={assignedUser.id}
                          className="flex items-center justify-between gap-2 px-3 py-2"
                        >
                          <span className="truncate text-sm font-semibold text-dark">
                            {assignedUser.name}
                          </span>
                          <Button
                            variant="link"
                            className="text-xs!"
                            disabled={
                              assignedUser.isSystem || isPending || isReassigning
                            }
                            onClick={() => {
                              setMoveError(null);
                              setMovingUser(assignedUser);
                            }}
                          >
                            Move
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              {role && (
                <section className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-dark">Permissions</h3>
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={allGroupsCollapsed}
                        label="Collapse all"
                        disabled={filteredGroups.length === 0}
                        onChange={(collapsed) =>
                          setCollapsedGroups(
                            collapsed
                              ? Object.fromEntries(
                                  filteredGroups.map((group) => [
                                    group.name,
                                    true,
                                  ]),
                                )
                              : {},
                          )
                        }
                      />
                      <Switch
                        checked={allVisibleSelected}
                        label="Select all"
                        disabled={isPending || visibleKeys.length === 0}
                        onChange={(checked) =>
                          setKeysSelection(visibleKeys, checked)
                        }
                      />
                    </div>
                  </div>

                  <Input
                    name="permissionSearch"
                    placeholder="Search modules…"
                    allowClear
                    prefix={<LuSearch size={16} aria-hidden="true" />}
                    onChange={(event) =>
                      setPermissionSearch(event.target.value)
                    }
                  />

                  {Boolean(permissionsError) && (
                    <div className="flex items-center justify-between gap-3 rounded-md bg-danger/10 px-3 py-2 text-xs font-semibold text-danger">
                      <span>Unable to load permissions.</span>
                      <Button
                        variant="link"
                        onClick={() => void refetchPermissions()}
                      >
                        Retry
                      </Button>
                    </div>
                  )}

                  {isLoadingPermissions ? (
                    <div className="flex flex-col gap-2" aria-hidden="true">
                      <div className="h-12 animate-pulse rounded bg-foreground" />
                      <div className="h-12 animate-pulse rounded bg-foreground" />
                    </div>
                  ) : filteredGroups.length === 0 ? (
                    <p className="text-sm text-gray">
                      No permissions match your search.
                    </p>
                  ) : (
                    filteredGroups.map((group) => {
                      const groupKeys = collectPermissionKeys([group]);
                      const allGroupSelected =
                        groupKeys.length > 0 &&
                        groupKeys.every((key) => permissionKeys.includes(key));

                      return (
                        <details
                          key={group.name}
                          open={
                            term.length > 0 || !collapsedGroups[group.name]
                          }
                          onToggle={(event) => {
                            if (term.length > 0) return;
                            const isOpen = event.currentTarget.open;
                            setCollapsedGroups((current) => ({
                              ...current,
                              [group.name]: !isOpen,
                            }));
                          }}
                          className="group overflow-hidden rounded-lg border border-border bg-background"
                        >
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 text-sm font-bold text-dark [&::-webkit-details-marker]:hidden">
                            {group.name}
                            <Switch
                              checked={allGroupSelected}
                              label="All"
                              disabled={isPending || groupKeys.length === 0}
                              onChange={(checked) =>
                                setKeysSelection(groupKeys, checked)
                              }
                            />
                          </summary>
                          <div className="border-t border-border">
                            {group.modules.map((module) => (
                              <div
                                key={module.name}
                                className="border-b border-border px-3 py-2.5 last:border-b-0"
                              >
                                <p className="text-sm font-semibold text-dark">
                                  {module.name}
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {module.permissions.map((permission) => {
                                    const enabled = permissionKeys.includes(
                                      permission.key,
                                    );

                                    return (
                                      <Button
                                        key={permission.key}
                                        variant={
                                          enabled ? "primary" : "secondary"
                                        }
                                        className="h-8! rounded-full! px-3! text-xs!"
                                        ariaPressed={enabled}
                                        disabled={isPending}
                                        onClick={() =>
                                          togglePermission(permission.key)
                                        }
                                      >
                                        {permission.action}
                                      </Button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </details>
                      );
                    })
                  )}
                </section>
              )}

              {submitError && (
                <p role="alert" className="text-sm font-semibold text-danger">
                  {submitError}
                </p>
              )}
            </Form>
          ) : null}
        </div>

        <div className="mt-4 flex gap-2">
          <Button
            fullWidth
            variant="secondary"
            disabled={isPending || isReassigning}
            onClick={handleClose}
          >
            Cancel
          </Button>
          <Button
            fullWidth
            loading={isPending}
            disabled={
              isReassigning || permissionsUnavailable || (isEditing && !role)
            }
            onClick={() => form.submit()}
          >
            {isEditing ? "Save role" : "Add role"}
          </Button>
        </div>
      </MobileSheet>

      <MobileSheet
        open={movingUser !== null}
        onClose={() => {
          if (!isReassigning) {
            setMovingUser(null);
            setMoveError(null);
            moveForm.resetFields();
          }
        }}
        title={`Move ${movingUser?.name ?? "user"}`}
        forceRender
      >
        <p className="text-sm leading-5 text-gray">
          Every user needs a role. Choose another role to remove this user
          from {role?.name ?? "this role"}.
        </p>

        <Form
          form={moveForm}
          layout="vertical"
          requiredMark={false}
          onFinish={(values) => void handleMoveUser(values)}
          className="mt-3 flex flex-col gap-3 [&_.ant-form-item]:mb-0"
        >
          <Select
            name="targetRoleId"
            label="New role"
            placeholder="Select another role"
            options={moveRoleOptions}
            loading={isLoadingRoles}
            isRequird
          />
          {moveRoleOptions.length === 0 && !isLoadingRoles && (
            <p className="text-sm text-gray">No other roles are available.</p>
          )}
        </Form>

        {moveError && (
          <p role="alert" className="mt-3 text-sm font-semibold text-danger">
            {moveError}
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <Button
            fullWidth
            variant="secondary"
            disabled={isReassigning}
            onClick={() => {
              setMovingUser(null);
              setMoveError(null);
              moveForm.resetFields();
            }}
          >
            Cancel
          </Button>
          <Button
            fullWidth
            loading={isReassigning}
            disabled={isLoadingRoles || moveRoleOptions.length === 0}
            onClick={() => moveForm.submit()}
          >
            Move user
          </Button>
        </div>
      </MobileSheet>
    </>
  );
}
