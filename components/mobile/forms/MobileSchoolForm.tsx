"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import {
  useSchoolsControllerCreate,
  useSchoolsControllerFindOne,
  useSchoolsControllerUpdate,
} from "@/app/api/endpoints";
import type {
  CreateSchoolDto,
  SchoolFindOneResponseDto,
  UpdateSchoolDto,
} from "@/app/api/schemas";
import type { SchoolFormValues } from "@/types/school";

type MobileSchoolFormProps = {
  open: boolean;
  schoolId?: string | null;
  onClose: () => void;
  onSaved: (message: string) => void;
};

const statusOptions = [
  { label: "Active", value: "Active" },
  { label: "Inactive", value: "Inactive" },
];

export default function MobileSchoolForm({
  open,
  schoolId,
  onClose,
  onSaved,
}: MobileSchoolFormProps) {
  const [form] = Form.useForm<SchoolFormValues>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const isEditing = Boolean(schoolId);

  const {
    data: detail,
    isLoading: isDetailLoading,
    isError: detailIsError,
    refetch: refetchDetail,
  } = useSchoolsControllerFindOne<SchoolFindOneResponseDto, unknown>(
    schoolId ?? "",
    {
      query: { enabled: open && isEditing, refetchOnMount: "always" },
    },
  );
  const { mutateAsync: createSchool, isPending: isCreating } =
    useSchoolsControllerCreate();
  const { mutateAsync: updateSchool, isPending: isUpdating } =
    useSchoolsControllerUpdate();
  const isPending = isCreating || isUpdating;
  const school = detail?.data;

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    form.resetFields();
  }, [open, schoolId, form]);

  useEffect(() => {
    if (!open || !isEditing || !school) return;
    form.setFieldsValue({
      name: school.name,
      email: school.email ?? "",
      phone: school.phone ?? "",
      address: school.address ?? "",
      status: school.isActive ? "Active" : "Inactive",
    });
  }, [open, isEditing, school, form]);

  function handleClose() {
    if (isPending) return;
    onClose();
  }

  async function handleSubmit(values: SchoolFormValues) {
    if (isPending) return;

    setSubmitError(null);
    const baseData = {
      name: values.name.trim(),
      email: values.email?.trim() || undefined,
      phone: values.phone?.trim() || undefined,
      address: values.address?.trim() || null,
      isActive: values.status === "Active",
    };

    try {
      if (isEditing && schoolId) {
        const payload: UpdateSchoolDto = baseData;
        await updateSchool({ id: schoolId, data: payload });
        onSaved("School updated successfully.");
      } else {
        const payload: CreateSchoolDto = {
          ...baseData,
          email: values.email?.trim() ?? "",
          phone: values.phone?.trim() ?? "",
          adminPassword: values.adminPassword ?? "",
        };
        await createSchool({ data: payload });
        onSaved("School added successfully.");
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
          message ?? `Unable to ${isEditing ? "update" : "add"} school.`,
        );
        return;
      }

      setSubmitError(`Unable to ${isEditing ? "update" : "add"} school.`);
    }
  }

  const showForm = !isEditing || (!isDetailLoading && !detailIsError && school);

  return (
    <MobileSheet
      open={open}
      onClose={handleClose}
      title={isEditing ? "Edit school" : "Add school"}
      forceRender
    >
      <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4">
        {isEditing && isDetailLoading ? (
          <div className="flex flex-col gap-3" aria-hidden="true">
            <div className="h-16 animate-pulse rounded bg-foreground" />
            <div className="h-16 animate-pulse rounded bg-foreground" />
            <div className="h-16 animate-pulse rounded bg-foreground" />
          </div>
        ) : isEditing && detailIsError ? (
          <div className="flex items-center justify-between gap-3 rounded-md bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">
            <span>Unable to load this school.</span>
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
            <Input
              name="name"
              label="School name"
              placeholder="Enter school name"
              autoComplete="organization"
              isRequird
              rules={[{ whitespace: true, message: "Enter a school name." }]}
            />
            <Input
              name="email"
              label="Email"
              type="email"
              placeholder="school@example.com"
              autoComplete="email"
              isRequird={!isEditing}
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
              isRequird={!isEditing}
              rules={[
                {
                  pattern: /^\+?[\d ()-]{7,20}$/,
                  message: "Enter a valid phone number.",
                },
              ]}
            />
            <Input
              name="address"
              label="Address"
              placeholder="Enter school address"
            />
            <Select
              name="status"
              label="Status"
              options={statusOptions}
              placeholder="Select status"
              isRequird
            />
            {!isEditing && (
              <Input
                name="adminPassword"
                label="Admin password"
                type="password"
                placeholder="Enter admin password"
                autoComplete="new-password"
                isRequird
                rules={[
                  { required: true, message: "Enter an admin password." },
                  {
                    min: 6,
                    message: "Password must be at least 6 characters.",
                  },
                ]}
              />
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
              ? isDetailLoading || detailIsError || !school
              : false
          }
          onClick={() => form.submit()}
        >
          {isEditing ? "Save school" : "Add school"}
        </Button>
      </div>
    </MobileSheet>
  );
}
