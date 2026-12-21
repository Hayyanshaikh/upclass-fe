"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import { userStatusOptions } from "@/constants/users";
import {
  useUserControllerCreate,
  useUserControllerFindOne,
  useUserControllerUpdate,
} from "@/app/api/endpoints";
import type {
  CreateUserDto,
  UpdateUserDto,
  UserFindOneResponseDto,
} from "@/app/api/schemas";
import { useIsSuperAdmin } from "@/hooks/useIsSuperAdmin";
import { useRoleDropdown } from "@/hooks/useRoleDropdown";
import type { UserFormValues } from "@/types/user-management";

type MobileUserFormProps = {
  open: boolean;
  userId?: string | null;
  onClose: () => void;
  onSaved: (message: string) => void;
};

export default function MobileUserForm({
  open,
  userId,
  onClose,
  onSaved,
}: MobileUserFormProps) {
  const [form] = Form.useForm<UserFormValues>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const isEditing = Boolean(userId);
  const {
    options: roleOptions,
    isLoading: rolesLoading,
    isError: rolesError,
  } = useRoleDropdown();
  const { isAdmin } = useIsSuperAdmin();

  const {
    data: detail,
    isLoading: isDetailLoading,
    error: detailError,
    refetch: refetchDetail,
  } = useUserControllerFindOne<UserFindOneResponseDto, unknown>(
    userId ?? "",
    {
      query: { enabled: open && isEditing, refetchOnMount: "always" },
    },
  );
  const { mutateAsync: createUser, isPending: isCreating } =
    useUserControllerCreate();
  const { mutateAsync: updateUser, isPending: isUpdating } =
    useUserControllerUpdate();
  const isPending = isCreating || isUpdating;
  const user = detail?.data;

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    form.resetFields();
  }, [open, userId, form]);

  useEffect(() => {
    if (!open || !isEditing || !user) return;
    form.setFieldsValue({
      name: user.name,
      role: user.roleId ?? user.role?.id ?? "",
      email: user.email,
      phone: user.phone ?? "",
      status: user.isActive ? "Active" : "Inactive",
    });
  }, [open, isEditing, user, form]);

  function handleClose() {
    if (isPending) return;
    onClose();
  }

  async function handleSubmit(values: UserFormValues) {
    if (isPending) return;

    setSubmitError(null);
    const fields = {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone?.trim() || null,
      roleId: values.role,
      isActive: values.status === "Active",
    };

    try {
      if (isEditing && userId) {
        const payload: UpdateUserDto = {
          ...fields,
          ...(values.password ? { password: values.password } : {}),
        };
        await updateUser({ data: payload, id: userId });
        onSaved("User updated successfully.");
      } else {
        const payload: CreateUserDto = {
          ...fields,
          password: values.password ?? "",
        };
        await createUser({ data: payload });
        onSaved("User added successfully.");
      }
    } catch (error) {
      if (isAxiosError(error)) {
        const body = error.response?.data as
          | { message?: string; data?: { errors?: string[] } }
          | undefined;
        const message = body?.data?.errors?.[0] ?? body?.message;

        if (error.response?.status === 409) {
          const field = message?.toLowerCase().includes("phone")
            ? "phone"
            : "email";
          const fallback =
            field === "phone"
              ? "Phone number already exists."
              : "Email already exists.";

          setSubmitError(message ?? fallback);
          form.setFields([{ name: field, errors: [message ?? fallback] }]);
          return;
        }

        setSubmitError(
          message ?? `Unable to ${isEditing ? "update" : "add"} user.`,
        );
        return;
      }

      setSubmitError(`Unable to ${isEditing ? "update" : "add"} user.`);
    }
  }

  const showForm = !isEditing || (!isDetailLoading && !detailError && user);

  return (
    <MobileSheet
      open={open}
      onClose={handleClose}
      title={isEditing ? "Edit user" : "Add user"}
      forceRender
    >
      <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4">
        {isEditing && isDetailLoading ? (
          <div className="flex flex-col gap-3" aria-hidden="true">
            <div className="h-16 animate-pulse rounded bg-foreground" />
            <div className="h-16 animate-pulse rounded bg-foreground" />
            <div className="h-16 animate-pulse rounded bg-foreground" />
          </div>
        ) : isEditing && detailError ? (
          <div className="flex items-center justify-between gap-3 rounded-md bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">
            <span>Unable to load this user.</span>
            <Button variant="link" onClick={() => void refetchDetail()}>
              Retry
            </Button>
          </div>
        ) : showForm ? (
          <Form
            form={form}
            layout="vertical"
            initialValues={{ status: "Active" }}
            requiredMark={false}
            onFinish={(values) => void handleSubmit(values)}
            onValuesChange={() => setSubmitError(null)}
            className="flex flex-col gap-4 [&_.ant-form-item]:mb-0"
          >
            {rolesError && (
              <p className="rounded-md bg-secondary/20 px-3 py-2 text-xs font-semibold text-warning">
                Unable to load role options.
              </p>
            )}
            <Input
              name="name"
              label="Full name"
              placeholder="Enter full name"
              autoComplete="name"
              isRequird
            />
            <Input
              name="email"
              label="Email"
              disabled={isEditing}
              type="email"
              placeholder="name@school.edu"
              autoComplete="email"
              isRequird
              rules={[
                {
                  pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: "Enter a valid email address.",
                },
              ]}
            />
            <Input
              name="phone"
              label="Phone"
              type="tel"
              placeholder="0300-0000000"
              autoComplete="tel"
              disabled={Boolean(user?.phone)}
              rules={[
                {
                  pattern: /^\+?[\d ()-]{7,20}$/,
                  message: "Enter a valid phone number.",
                },
              ]}
            />
            {isAdmin && (
              <Input
                name="password"
                label="Password"
                type="password"
                placeholder={
                  isEditing
                    ? "Leave blank to keep current password"
                    : "Enter password"
                }
                autoComplete="new-password"
                isRequird={!isEditing}
                rules={[
                  {
                    min: 8,
                    message: "Password must be at least 8 characters.",
                  },
                  { pattern: /\S/, message: "Password cannot be blank." },
                ]}
              />
            )}
            <Select
              name="role"
              label="Role"
              options={roleOptions}
              placeholder="Select role"
              loading={rolesLoading}
              disabled={rolesError}
              isRequird
            />
            <Select
              name="status"
              label="Status"
              options={userStatusOptions}
              placeholder="Select status"
              isRequird
            />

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
          disabled={isPending}
          onClick={handleClose}
        >
          Cancel
        </Button>
        <Button
          fullWidth
          loading={isPending}
          disabled={
            isEditing
              ? isDetailLoading || Boolean(detailError) || !user
              : rolesLoading || rolesError
          }
          onClick={() => form.submit()}
        >
          {isEditing ? "Save user" : "Add user"}
        </Button>
      </div>
    </MobileSheet>
  );
}
