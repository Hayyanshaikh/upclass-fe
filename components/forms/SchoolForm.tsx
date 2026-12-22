"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";
import { LuSave, LuX } from "react-icons/lu";
import dayjs, { type Dayjs } from "dayjs";
import Input from "@/components/ui/Input";
import SectionCard from "@/components/ui/SectionCard";
import Button from "@/components/ui/Button";
import PageHeader from "@/components/shared/PageHeader";
import ErrorDialog from "@/components/shared/ErrorDialog";
import SuccessDialog from "@/components/shared/SuccessDialog";
import Dialog from "@/components/ui/Dialog";
import TimePicker from "@/components/ui/TimePicker";
import MultiSelect from "@/components/ui/MultiSelect";
import {
  useSchoolsControllerCreate,
  useSchoolsControllerFindAll,
  useSchoolsControllerUpdate,
} from "@/app/api/endpoints";
import type {
  CreateSchoolDto,
  CreateSchoolSetupDto,
  UpdateSchoolDto,
} from "@/app/api/schemas";
import type { SchoolFormProps, SchoolFormValues, SchoolSetupValues } from "@/types/school";
import Select from "../ui/Select";
import { DAYS_OPTIONS } from "@/constants/settings";

const statusOptions = ["Active", "Inactive"].map((value) => ({
  label: value,
  value,
}));

type BaseSchoolData = {
  name?: string;
  email?: string;
  phone?: string;
  address?: string | null;
  isActive?: boolean;
  adminPassword?: string;
};

function toSetupPayload(values: SchoolSetupValues): CreateSchoolSetupDto {
  const classes = values.classes
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const sections = values.sections
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const payload: CreateSchoolSetupDto = {};

  if (classes?.length) payload.classes = classes;
  if (sections?.length) payload.sections = sections;
  if (values.openingTime) {
    payload.openingTime = (values.openingTime as Dayjs).format("HH:mm");
  }
  if (values.closingTime) {
    payload.closingTime = (values.closingTime as Dayjs).format("HH:mm");
  }
  if (values.workingDays?.length) payload.workingDays = values.workingDays;

  return Object.keys(payload).length ? payload : ({} as CreateSchoolSetupDto);
}

export default function SchoolForm({ school }: SchoolFormProps) {
  const router = useRouter();
  const [form] = Form.useForm<SchoolFormValues>();
  const [setupForm] = Form.useForm<SchoolSetupValues>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [successRedirect, setSuccessRedirect] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [pendingBase, setPendingBase] = useState<BaseSchoolData | null>(null);

  const { mutateAsync: createSchool, isPending: isCreating } =
    useSchoolsControllerCreate();
  const { mutateAsync: updateSchool, isPending: isUpdating } =
    useSchoolsControllerUpdate();
  const { refetch } = useSchoolsControllerFindAll();
  const isPending = isCreating || isUpdating;

  useEffect(() => {
    if (!school) return;
    form.setFieldsValue({
      name: school.name,
      email: school.email ?? undefined,
      phone: school.phone ?? undefined,
      address: school.address ?? undefined,
      status: school.isActive ? "Active" : "Inactive",
      adminPassword: "",
    });
  }, [form, school]);

  useEffect(() => {
    if (school) return;
    return () => form.resetFields();
  }, [form, school]);

  async function handleBaseSubmit(values: SchoolFormValues) {
    if (isSaving || isPending) return;

    setSubmitError(null);
    setSubmitSuccess(null);

    const baseData: BaseSchoolData = {
      name: values.name?.trim(),
      email: values.email?.trim() || undefined,
      phone: values.phone?.trim() || undefined,
      address: values.address?.trim() || null,
      isActive: values.status === "Active",
    };

    if (school) {
      const data: UpdateSchoolDto = baseData;
      setIsSaving(true);
      try {
        await updateSchool({ id: school.id, data });
        await refetch();
        setSubmitSuccess("School updated successfully.");
      } catch (error) {
        setSubmitError(extractError(error, "update"));
      } finally {
        setIsSaving(false);
      }
      return;
    }

    // Create mode: hold base data, then open the setup dialog.
    setPendingBase({ ...baseData, adminPassword: values.adminPassword });
    setSetupOpen(true);
  }

  async function handleSetupConfirm() {
    let setupValues: SchoolSetupValues;
    try {
      setupValues = await setupForm.validateFields();
    } catch {
      return;
    }

    const base = pendingBase;
    if (!base) return;

    const setupPayload = toSetupPayload(setupValues);

    const data: CreateSchoolDto = {
      name: base.name ?? "",
      email: base.email ?? "",
      phone: base.phone ?? "",
      address: base.address ?? null,
      isActive: base.isActive,
      adminPassword: base.adminPassword ?? "",
      ...(Object.keys(setupPayload).length ? { setup: setupPayload } : {}),
    };

    setIsSaving(true);
    try {
      const response = await createSchool({ data });
      setSetupOpen(false);
      setSuccessRedirect(
        `/schools/edit/${encodeURIComponent(response.data.id)}`,
      );
      setSubmitSuccess("School added successfully.");
    } catch (error) {
      setSubmitError(extractError(error, "add"));
    } finally {
      setIsSaving(false);
    }
  }

  function extractError(error: unknown, action: "add" | "update") {
    const body = isAxiosError(error)
      ? (error.response?.data as
          | { message?: string; data?: { errors?: string[] } }
          | undefined)
      : undefined;

    const message =
      body?.data?.errors?.[0] ??
      body?.message ??
      (error instanceof Error ? error.message : undefined);

    return message ?? `Unable to ${action} school.`;
  }

  function closeSuccessDialog() {
    setSubmitSuccess(null);
    if (successRedirect) {
      router.push(successRedirect);
      setSuccessRedirect(null);
    }
  }

  return (
    <div>
      <PageHeader
        title={school ? `Edit ${school.name}` : "Add school"}
        compactMobile
        breadcrumbs={[
          { title: "Schools", href: "/schools" },
          { title: school ? "Edit school" : "Add school" },
        ]}
        actions={
          <div className="flex gap-2 sm:gap-3">
            <Button
              variant="secondary"
              className="size-11! p-0! sm:h-11! sm:w-auto! sm:px-4!"
              disabled={isPending}
              onClick={() => router.push("/schools")}
            >
              <LuX size={18} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Cancel</span>
            </Button>
            <Button
              className="size-11! p-0! sm:h-11! sm:w-auto! sm:px-4!"
              loading={isSaving}
              onClick={() => form.submit()}
            >
              <LuSave size={18} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">
                {school ? "Update school" : "Add school"}
              </span>
            </Button>
          </div>
        }
      />

      <ErrorDialog
        open={submitError !== null}
        message={submitError ?? ""}
        onClose={() => setSubmitError(null)}
      />
      <SuccessDialog
        open={submitSuccess !== null}
        message={submitSuccess ?? ""}
        onClose={closeSuccessDialog}
      />

      <Form
        form={form}
        layout="vertical"
        initialValues={
          school
            ? {
                name: school.name,
                email: school.email ?? undefined,
                phone: school.phone ?? undefined,
                address: school.address ?? undefined,
                status: school.isActive ? "Active" : "Inactive",
                adminPassword: "",
              }
            : { status: "Active" }
        }
        onFinish={(values) => void handleBaseSubmit(values)}
        onValuesChange={() => {
          setSubmitError(null);
          setSubmitSuccess(null);
        }}
        scrollToFirstError
        requiredMark={false}
        className="flex flex-col gap-5"
      >
        <SectionCard title="School details" autoHeight>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              name="name"
              label="School name"
              placeholder="Enter school name"
              isRequird
              rules={[{ whitespace: true, message: "Enter a school name." }]}
            />
            <Input
              name="email"
              label="Email"
              placeholder="school@example.com"
              type="email"
              isRequird={!school}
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
              placeholder="Enter phone number"
              type="tel"
              isRequird={!school}
              rules={[
                {
                  pattern: /^\+?[\d ()-]{7,20}$/,
                  message: "Enter a valid phone number.",
                },
              ]}
            />

            <Select
              name="status"
              label="Status"
              options={statusOptions}
              placeholder="Select status"
              isRequird
            />
            <div className="col-span-1 md:col-span-2">
              <Input
                name="address"
                label="Address"
                placeholder="Enter school address"
              />
            </div>
          </div>
        </SectionCard>

        {!school && (
          <SectionCard title="Admin account" autoHeight>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="col-span-2">
                <Input
                  name="adminPassword"
                  label="Admin password"
                  placeholder="Enter admin password"
                  type="password"
                  isRequird
                  rules={[
                    { required: true, message: "Enter an admin password." },
                    {
                      min: 6,
                      message: "Password must be at least 6 characters.",
                    },
                  ]}
                />
              </div>
            </div>
          </SectionCard>
        )}
      </Form>

      {!school && (
        <Dialog
          open={setupOpen}
          title="Set up school structure"
          okText="Create school"
          confirmLoading={isSaving}
          onConfirm={handleSetupConfirm}
          onClose={() => {
            if (!isSaving) setSetupOpen(false);
          }}
          width={640}
        >
          <p className="mb-4 text-sm text-gray">
            These details will be seeded into the new school so the admin does
            not have to set them up manually. Leave any field blank to use
            sensible defaults.
          </p>
          <Form form={setupForm} layout="vertical" className="space-y-4!">
            <Input
              name="classes"
              label="Classes (comma separated)"
              placeholder="e.g. Nursery, KG, 1, 2, 3"
            />
            <Input
              name="sections"
              label="Sections (comma separated)"
              placeholder="e.g. A, B, C"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TimePicker name="openingTime" label="Opening time" />
              <TimePicker name="closingTime" label="Closing time" />
            </div>
            <MultiSelect
              name="workingDays"
              label="Working days"
              options={DAYS_OPTIONS}
            />
          </Form>
        </Dialog>
      )}
    </div>
  );
}
