"use client";

import { useMemo, useState } from "react";
import { Form } from "antd";
import { useRouter } from "next/navigation";
import { LuSave, LuTrash2, LuX } from "react-icons/lu";
import PageHeader from "@/components/shared/PageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import SectionCard from "@/components/ui/SectionCard";
import Select from "@/components/ui/Select";
import SuccessDialog from "@/components/shared/SuccessDialog";
import ErrorDialog from "@/components/shared/ErrorDialog";
import {
  defaultFeeHeads,
  feeGraceOptions,
  feeHeadBillingTypeOptions,
  feeHeadMonthOptions,
  feeStructureStatusOptions,
} from "@/constants/fee-structure";
import { formatRupees } from "@/constants/fees";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import {
  useFeeStructuresControllerCreate,
  useFeeStructuresControllerLookup,
  useFeeStructuresControllerUpdate,
} from "@/app/api/endpoints";
import type {
  CreateFeeStructureDto,
  FeeHeadInputDto,
  FeeStructureDto,
} from "@/app/api/schemas";

type FeeStructureFormProps = {
  structure?: FeeStructureDto;
};

type FormValues = {
  classId: string;
  status: CreateFeeStructureDto["status"];
  feeHeads: FeeHeadInputDto[];
  dueDay?: number;
  lateFine?: number;
  siblingDiscount?: number;
  gracePeriod: string;
};

type Feedback = {
  tone: "success" | "error";
  message: string;
};

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error !== "object" || error === null) {
    return error instanceof Error ? error.message : fallback;
  }
  const body = (error as { response?: { data?: unknown } }).response?.data as
    | { message?: string; data?: { errors?: string[] } }
    | undefined;
  return body?.data?.errors?.[0] ?? body?.message ?? fallback;
}

export default function FeeStructureForm({ structure }: FeeStructureFormProps) {
  const router = useRouter();
  const [form] = Form.useForm<FormValues>();
  const { options: classOptions, isLoading: classesLoading } =
    useClassDropdown();
  const { data: lookup } = useFeeStructuresControllerLookup();
  const { mutateAsync: createStructure, isPending: isCreating } =
    useFeeStructuresControllerCreate();
  const { mutateAsync: updateStructure, isPending: isUpdating } =
    useFeeStructuresControllerUpdate();
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const initialValues: FormValues = {
    classId: structure?.classId ?? "",
    status: structure?.status ?? "Active",
    feeHeads: structure?.feeHeads?.length
      ? structure.feeHeads.map((head) => ({
          name: head.name,
          amount: head.amount,
          billingType: head.billingType,
          applyMonth: head.applyMonth ?? undefined,
        }))
      : defaultFeeHeads.map((head) => ({ ...head })),
    dueDay: structure?.dueDay ?? 10,
    lateFine: structure?.lateFine ?? 0,
    siblingDiscount: structure?.siblingDiscount ?? 0,
    gracePeriod: String(structure?.gracePeriod ?? 0),
  };

  const watchedHeads = Form.useWatch("feeHeads", form) as
    | FeeHeadInputDto[]
    | undefined;
  const heads = watchedHeads ?? initialValues.feeHeads;
  const totals = heads.reduce(
    (acc, head) => {
      const amount = Number(head?.amount) || 0;
      if (head?.billingType === "Yearly") acc.yearly += amount;
      else if (head?.billingType === "One-time") acc.oneTime += amount;
      else acc.monthly += amount;
      return acc;
    },
    { monthly: 0, yearly: 0, oneTime: 0 },
  );

  const takenClassIds = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of lookup?.data ?? []) {
      if (item.structureId && item.structureId !== structure?.id) {
        map.set(item.classId, item.structureId);
      }
    }
    return map;
  }, [lookup, structure?.id]);

  const classSelectOptions = classOptions.map((option) => ({
    ...option,
    disabled: takenClassIds.has(option.value),
  }));

  async function handleSubmit(values: FormValues) {
    if (!values.feeHeads?.length) {
      form.setFields([
        { name: ["feeHeads"], errors: ["Add at least one fee head"] },
      ]);
      return;
    }

    const feeHeads = values.feeHeads.map((head) => {
      const billingType = head.billingType ?? "Monthly";
      return {
        name: head.name.trim(),
        amount: Number(head.amount) || 0,
        billingType,
        applyMonth:
          billingType === "Yearly" ? Number(head.applyMonth) : undefined,
      };
    });

    if (feeHeads.some((head) => !head.name)) {
      form.setFields([
        { name: ["feeHeads"], errors: ["Every fee head needs a name"] },
      ]);
      return;
    }

    if (feeHeads.some((head) => head.billingType === "Yearly" && !head.applyMonth)) {
      form.setFields([
        {
          name: ["feeHeads"],
          errors: ["Select a billing month for every yearly fee head"],
        },
      ]);
      return;
    }

    const payload: CreateFeeStructureDto = {
      classId: values.classId,
      status: values.status,
      feeHeads,
      dueDay: values.dueDay ? Number(values.dueDay) : 1,
      lateFine: values.lateFine ? Number(values.lateFine) : 0,
      siblingDiscount: values.siblingDiscount
        ? Number(values.siblingDiscount)
        : 0,
      gracePeriod: Number(values.gracePeriod) as 0 | 3 | 5 | 7,
    };

    try {
      if (structure) {
        await updateStructure({ id: structure.id, data: payload });
        setFeedback({
          tone: "success",
          message: "Fee structure updated successfully.",
        });
      } else {
        await createStructure({ data: payload });
        setFeedback({
          tone: "success",
          message: "Fee structure created successfully.",
        });
      }
    } catch (error) {
      setFeedback({
        tone: "error",
        message: getErrorMessage(
          error,
          "Unable to save the fee structure. Please try again.",
        ),
      });
    }
  }

  const saving = isCreating || isUpdating;

  return (
    <>
      <PageHeader
        title={structure ? "Edit fee structure" : "Add fee structure"}
        compactMobile
        breadcrumbs={[
          { title: "Fee structure", href: "/fee-structure" },
          { title: structure ? "Edit" : "Add" },
        ]}
        actions={
          <div className="flex gap-2 sm:gap-3">
            <Button
              variant="secondary"
              className="size-11! p-0! sm:h-11! sm:w-auto! sm:px-4!"
              onClick={() => router.push("/fee-structure")}
            >
              <LuX size={18} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Cancel</span>
            </Button>
            <Button
              className="size-11! p-0! sm:h-11! sm:w-auto! sm:px-4!"
              loading={saving}
              onClick={() => form.submit()}
            >
              <LuSave size={18} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">
                {structure ? "Update fee structure" : "Save fee structure"}
              </span>
            </Button>
          </div>
        }
      />

      <Form
        key={structure?.id ?? "add"}
        form={form}
        initialValues={initialValues}
        layout="vertical"
        onFinish={handleSubmit}
        scrollToFirstError
      >
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
          <div className="flex min-w-0 flex-col gap-5">
            <SectionCard title="Class and schedule" className="h-auto!">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  name="classId"
                  label="Class"
                  placeholder={classesLoading ? "Loading classes" : "Select"}
                  options={classSelectOptions}
                  loading={classesLoading}
                  isRequird
                />
                <Select
                  name="status"
                  label="Status"
                  options={feeStructureStatusOptions}
                  isRequird
                  showSearch={false}
                />
                <Select
                  name="gracePeriod"
                  label="Grace period"
                  options={feeGraceOptions}
                  showSearch={false}
                />
              </div>
              {takenClassIds.size > 0 && (
                <p className="mt-3 text-xs text-gray">
                  Classes that already have a fee structure are disabled in the
                  list.
                </p>
              )}
            </SectionCard>

            <SectionCard title="Fee heads" className="h-auto!">
              <Form.List
                name="feeHeads"
                rules={[
                  {
                    validator: async (_, feeHeadList) => {
                      if (!feeHeadList?.length)
                        throw new Error("Add at least one fee head");
                    },
                  },
                ]}
              >
                {(fields, { add, remove }, { errors }) => (
                  <div className="flex flex-col gap-3">
                    {fields.map((field, index) => {
                      const isYearly =
                        heads[field.name]?.billingType === "Yearly";
                      return (
                        <div key={field.key} className="flex items-end gap-2">
                          <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
                            <Input
                              name={[field.name, "name"]}
                              label="Fee head"
                              placeholder="Fee head name"
                              isRequird
                            />
                            <Input
                              name={[field.name, "amount"]}
                              label="Amount (Rs.)"
                              type="number"
                              placeholder="0"
                              isRequird
                              rules={[
                                {
                                  pattern: /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/,
                                  message: "Enter a valid amount",
                                },
                              ]}
                            />
                            <Select
                              name={[field.name, "billingType"]}
                              label="Billing"
                              options={feeHeadBillingTypeOptions}
                              isRequird
                              showSearch={false}
                              onChange={(value) => {
                                if (value !== "Yearly") {
                                  form.setFieldValue(
                                    ["feeHeads", field.name, "applyMonth"],
                                    undefined,
                                  );
                                }
                              }}
                            />
                            <Select
                              name={[field.name, "applyMonth"]}
                              label="Month"
                              placeholder="—"
                              options={feeHeadMonthOptions}
                              isRequird={isYearly}
                              disabled={!isYearly}
                              showSearch={false}
                            />
                          </div>
                          <Button
                            variant="text"
                            danger
                            className="shrink-0"
                            onClick={() => remove(field.name)}
                          >
                            <LuTrash2 aria-hidden="true" />
                            <span className="sr-only">
                              Remove fee head {index + 1}
                            </span>
                          </Button>
                        </div>
                      );
                    })}
                    <div>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          add({
                            name: "",
                            amount: 0,
                            billingType: "Monthly",
                          })
                        }
                      >
                        Add fee head
                      </Button>
                    </div>
                    <Form.ErrorList errors={errors} />
                  </div>
                )}
              </Form.List>
            </SectionCard>

            <SectionCard title="Due date and fine" className="h-auto!">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  name="dueDay"
                  label="Due day of month"
                  type="number"
                  placeholder="10"
                  rules={[
                    {
                      pattern: /^(?:[1-9]|[12]\d|3[01])$/,
                      message: "Enter a day from 1 to 31",
                    },
                  ]}
                />
                <Input
                  name="lateFine"
                  label="Late fine (Rs.)"
                  type="number"
                  placeholder="0"
                  rules={[
                    {
                      pattern: /^\d+(?:\.\d{1,2})?$/,
                      message: "Enter a valid amount",
                    },
                  ]}
                />
                <Input
                  name="siblingDiscount"
                  label="Sibling discount (%)"
                  type="number"
                  placeholder="0"
                  rules={[
                    {
                      pattern: /^(?:100|\d{1,2})$/,
                      message: "Enter a percentage from 0 to 100",
                    },
                  ]}
                />
              </div>
            </SectionCard>
          </div>

          <div className="xl:sticky xl:top-5">
            <SectionCard title="Summary" className="h-auto!">
              <p className="text-sm text-gray">
                Recurring totals for the selected class
              </p>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-gray">Monthly</dt>
                  <dd className="font-bold text-dark">
                    {formatRupees(totals.monthly)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-gray">Yearly</dt>
                  <dd className="font-bold text-dark">
                    {formatRupees(totals.yearly)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-gray">One-time</dt>
                  <dd className="font-bold text-dark">
                    {formatRupees(totals.oneTime)}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 border-t border-border pt-4 text-sm text-gray">
                Monthly heads bill every month. Yearly heads bill once a year in
                their billing month. One-time heads (for example an admission
                fee) bill only in the student&apos;s admission month.
              </p>
            </SectionCard>
          </div>
        </div>

      </Form>

      <SuccessDialog
        open={feedback?.tone === "success"}
        message={feedback?.tone === "success" ? feedback.message : ""}
        onClose={() => {
          setFeedback(null);
          router.push("/fee-structure");
        }}
      />
      <ErrorDialog
        open={feedback?.tone === "error"}
        message={feedback?.tone === "error" ? feedback.message : ""}
        onClose={() => setFeedback(null)}
      />
    </>
  );
}
