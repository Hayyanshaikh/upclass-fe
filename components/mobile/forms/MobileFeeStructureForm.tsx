"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import { LuTrash2 } from "react-icons/lu";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import MobileIconButton from "@/components/mobile/ui/MobileIconButton";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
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

type MobileFeeStructureFormProps = {
  open: boolean;
  structure?: FeeStructureDto | null;
  onClose: () => void;
  onSaved: (message: string) => void | Promise<void>;
};

type FeeStructureFormValues = {
  classId: string;
  status: CreateFeeStructureDto["status"];
  feeHeads: FeeHeadInputDto[];
  dueDay?: number;
  lateFine?: number;
  siblingDiscount?: number;
  gracePeriod: string;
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

function buildInitialValues(
  source?: FeeStructureDto | null,
): FeeStructureFormValues {
  return {
    classId: source?.classId ?? "",
    status: source?.status ?? "Active",
    feeHeads: source?.feeHeads?.length
      ? source.feeHeads.map((head) => ({
          name: head.name,
          amount: head.amount,
          billingType: head.billingType,
          applyMonth: head.applyMonth ?? undefined,
        }))
      : defaultFeeHeads.map((head) => ({ ...head })),
    dueDay: source?.dueDay ?? 10,
    lateFine: source?.lateFine ?? 0,
    siblingDiscount: source?.siblingDiscount ?? 0,
    gracePeriod: String(source?.gracePeriod ?? 0),
  };
}

export default function MobileFeeStructureForm({
  open,
  structure,
  onClose,
  onSaved,
}: MobileFeeStructureFormProps) {
  const [form] = Form.useForm<FeeStructureFormValues>();
  const { options: classOptions, isLoading: classesLoading } =
    useClassDropdown();
  const { data: lookup } = useFeeStructuresControllerLookup();
  const { mutateAsync: createStructure, isPending: isCreating } =
    useFeeStructuresControllerCreate();
  const { mutateAsync: updateStructure, isPending: isUpdating } =
    useFeeStructuresControllerUpdate();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEditing = Boolean(structure);
  const saving = isCreating || isUpdating;
  const initialValues = buildInitialValues(structure);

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

  const takenClassIds = new Map<string, string>();
  for (const item of lookup?.data ?? []) {
    if (item.structureId && item.structureId !== structure?.id) {
      takenClassIds.set(item.classId, item.structureId);
    }
  }

  const classSelectOptions = classOptions.map((option) => ({
    ...option,
    disabled: takenClassIds.has(option.value),
  }));

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    form.resetFields();
    form.setFieldsValue(buildInitialValues(structure));
  }, [open, structure, form]);

  async function handleSubmit(values: FeeStructureFormValues) {
    if (saving) return;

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

    if (
      feeHeads.some(
        (head) => head.billingType === "Yearly" && !head.applyMonth,
      )
    ) {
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

    setSubmitError(null);
    try {
      if (structure) {
        await updateStructure({ id: structure.id, data: payload });
        await onSaved("Fee structure updated successfully.");
      } else {
        await createStructure({ data: payload });
        await onSaved("Fee structure created successfully.");
      }
    } catch (error) {
      setSubmitError(
        getErrorMessage(
          error,
          "Unable to save the fee structure. Please try again.",
        ),
      );
    }
  }

  return (
    <MobileSheet
      open={open}
      onClose={() => {
        if (!saving) onClose();
      }}
      title={isEditing ? "Edit fee structure" : "Add fee structure"}
      closeLabel="Close fee structure form"
      forceRender
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={initialValues}
        requiredMark={false}
        onFinish={(values) => void handleSubmit(values)}
        onValuesChange={() => setSubmitError(null)}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="-mx-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-1 [&_.ant-form-item]:mb-0">
          <h3 className="text-sm font-semibold text-dark">
            Class and schedule
          </h3>
          <Select
            name="classId"
            label="Class"
            placeholder={classesLoading ? "Loading classes" : "Select"}
            options={classSelectOptions}
            loading={classesLoading}
            isRequird
          />
          <div className="grid grid-cols-2 gap-3">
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
            <p className="text-xs text-gray">
              Classes that already have a fee structure are disabled in the
              list.
            </p>
          )}

          <h3 className="text-sm font-semibold text-dark">Fee heads</h3>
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
                  const isYearly = heads[field.name]?.billingType === "Yearly";

                  return (
                    <div
                      key={field.key}
                      className="flex flex-col gap-3 rounded-lg border border-border p-3"
                    >
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <Input
                            name={[field.name, "name"]}
                            label="Fee head"
                            placeholder="Fee head name"
                            isRequird
                          />
                        </div>
                        <MobileIconButton
                          variant="danger"
                          label={`Remove fee head ${index + 1}`}
                          className="mt-7"
                          onClick={() => remove(field.name)}
                        >
                          <LuTrash2 size={18} aria-hidden="true" />
                        </MobileIconButton>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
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
                      </div>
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
                  );
                })}
                <Button
                  variant="secondary"
                  fullWidth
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
                <Form.ErrorList errors={errors} />
              </div>
            )}
          </Form.List>

          <h3 className="text-sm font-semibold text-dark">
            Due date and fine
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <Input
              name="dueDay"
              label="Due day"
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
          </div>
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

          <h3 className="text-sm font-semibold text-dark">Summary</h3>
          <dl className="flex flex-col gap-2.5 rounded-lg border border-border p-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-gray">Monthly</dt>
              <dd className="font-bold text-dark">
                {formatRupees(totals.monthly)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-gray">Yearly</dt>
              <dd className="font-bold text-dark">
                {formatRupees(totals.yearly)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-gray">One-time</dt>
              <dd className="font-bold text-dark">
                {formatRupees(totals.oneTime)}
              </dd>
            </div>
          </dl>
          <p className="text-xs leading-5 text-gray">
            Monthly heads bill every month. Yearly heads bill once a year in
            their billing month. One-time heads (for example an admission fee)
            bill only in the student&apos;s admission month.
          </p>

          {submitError && (
            <p
              role="alert"
              className="rounded-md bg-danger/10 px-3 py-2 text-sm font-semibold text-danger"
            >
              {submitError}
            </p>
          )}
        </div>

        <div className="mt-3 flex shrink-0 gap-2 border-t border-border pt-3">
          <Button
            fullWidth
            variant="secondary"
            disabled={saving}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button fullWidth loading={saving} onClick={() => form.submit()}>
            {isEditing ? "Save changes" : "Add fee structure"}
          </Button>
        </div>
      </Form>
    </MobileSheet>
  );
}
