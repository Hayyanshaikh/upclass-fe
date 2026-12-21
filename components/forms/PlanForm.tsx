"use client";

import { useState } from "react";
import { Form } from "antd";
import dayjs from "dayjs";
import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";
import { LuSave, LuX } from "react-icons/lu";
import PageHeader from "@/components/shared/PageHeader";
import ErrorDialog from "@/components/shared/ErrorDialog";
import SuccessDialog from "@/components/shared/SuccessDialog";
import PlanModulesSection from "@/components/plans/PlanModulesSection";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import Input from "@/components/ui/Input";
import SectionCard from "@/components/ui/SectionCard";
import Select from "@/components/ui/Select";
import DateRangePicker from "@/components/ui/DateRangePicker";
import TextArea from "@/components/ui/TextArea";
import {
  billingCycleDurationLabels,
  billingCycleOptions,
} from "@/constants/plans";
import { ROUTE_NAMES } from "@/constants/routes";
import {
  usePlansControllerCreate,
  usePlansControllerModuleCatalog,
  usePlansControllerUpdate,
} from "@/app/api/endpoints";
import type {
  CreatePlanDto,
  PlanDataDto,
  UpdatePlanDto,
} from "@/app/api/schemas";

type PlanFormValues = {
  name: string;
  description?: string;
  price?: string;
  billingCycle: string;
  trialDays?: string;
  customDateRange?: any;
  isActive: boolean;
  isPublic: boolean;
};

type PlanFormProps = {
  plan?: PlanDataDto;
  onSaved?: () => Promise<unknown> | void;
};

const amountRules = [
  {
    pattern: /^\d+(\.\d{1,2})?$/,
    message: "Enter a valid amount.",
  },
];

const wholeNumberRules = [
  {
    pattern: /^\d+$/,
    message: "Enter a whole number.",
  },
];

export default function PlanForm({ plan, onSaved }: PlanFormProps) {
  const router = useRouter();
  const [form] = Form.useForm<PlanFormValues>();
  const selectedBillingCycle =
    Form.useWatch("billingCycle", form) ?? plan?.billingCycle ?? "MONTHLY";
  const [moduleKeys, setModuleKeys] = useState<string[]>(
    plan?.moduleKeys ?? [],
  );
  const [showModuleValidation, setShowModuleValidation] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const {
    data: catalogResponse,
    isLoading: isLoadingModules,
    error: modulesError,
    refetch: refetchModules,
  } = usePlansControllerModuleCatalog();
  const { mutateAsync: createPlan, isPending: isCreating } =
    usePlansControllerCreate();
  const { mutateAsync: updatePlan, isPending: isUpdating } =
    usePlansControllerUpdate();
  const isPending = isCreating || isUpdating;

  async function handleSubmit(values: PlanFormValues) {
    if (isPending) return;

    if (moduleKeys.length === 0) {
      setShowModuleValidation(true);
      return;
    }

    setShowModuleValidation(false);
    setSubmitError(null);
    setSubmitSuccess(null);

    const data: CreatePlanDto = {
      name: values.name.trim(),
      description: values.description?.trim() || undefined,
      price: values.price ? Number(values.price) : 0,
      billingCycle: values.billingCycle as CreatePlanDto["billingCycle"],
      trialDays: values.trialDays ? Number(values.trialDays) : 0,
      isActive: values.isActive,
      isPublic: values.isPublic,
      moduleKeys,
    };
    if (values.billingCycle === "CUSTOM" && values.customDateRange?.length === 2) {
      const [start, end] = values.customDateRange;
      (data as any).customStartDate = start.toISOString();
      (data as any).customEndDate = end.toISOString();
      (data as any).customDays = end.diff(start, "day") + 1;
    }

    try {
      if (plan) {
        await updatePlan({ id: plan.id, data: data as UpdatePlanDto });
        await onSaved?.();
        setSubmitSuccess("Plan updated successfully.");
      } else {
        await createPlan({ data });
        setSubmitSuccess("Plan added successfully.");
      }
    } catch (error) {
      const message = isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)?.message
        : undefined;

      if (isAxiosError(error) && error.response?.status === 409) {
        form.setFields([
          {
            name: "name",
            errors: [message ?? "A plan with this name already exists."],
          },
        ]);
        setSubmitError(message ?? "A plan with this name already exists.");
        return;
      }

      setSubmitError(message ?? `Unable to ${plan ? "update" : "add"} plan.`);
    }
  }

  return (
    <div>
      <PageHeader
        title={plan?.name ?? "Add plan"}
        compactMobile
        breadcrumbs={[
          { title: "Plans", href: ROUTE_NAMES.planListing },
          { title: plan ? "Edit plan" : "Add plan" },
        ]}
        actions={
          <div className="flex gap-2 sm:gap-3">
            <Button
              variant="secondary"
              className="size-11! p-0! sm:h-11! sm:w-auto! sm:px-4!"
              disabled={isPending}
              onClick={() => {
                if (!plan) form.resetFields();
                router.push(ROUTE_NAMES.planListing);
              }}
            >
              <LuX size={18} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Cancel</span>
            </Button>
            <Button
              className="size-11! p-0! sm:h-11! sm:w-auto! sm:px-4!"
              loading={isPending}
              onClick={() => form.submit()}
            >
              <LuSave size={18} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">
                {plan ? "Save plan" : "Add plan"}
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
        onClose={() => {
          setSubmitSuccess(null);
          if (!plan) router.push(ROUTE_NAMES.planListing);
        }}
      />

      <Form
        form={form}
        layout="vertical"
        initialValues={{
          name: plan?.name,
          description: plan?.description ?? "",
          price: plan ? String(plan.price) : "",
           billingCycle: plan?.billingCycle ?? "MONTHLY",
           trialDays: plan ? String(plan.trialDays) : "0",
           customDateRange:
             plan?.customStartDate && plan?.customEndDate
               ? [dayjs(plan.customStartDate), dayjs(plan.customEndDate)]
               : undefined,
          isActive: plan?.isActive ?? true,
          isPublic: plan?.isPublic ?? true,
        }}
        onFinish={(values) => void handleSubmit(values)}
        scrollToFirstError
        requiredMark={false}
        className="flex flex-col gap-5"
      >
        <SectionCard title="Plan details" autoHeight>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              name="name"
              label="Plan name"
              placeholder="e.g. Fee Management Only"
              isRequird
              rules={[
                { whitespace: true, message: "Enter a plan name." },
                {
                  max: 100,
                  message: "Plan name must be 100 characters or less.",
                },
              ]}
            />
            <Input
              name="price"
              label="Price (Rs.)"
              type="number"
              placeholder="e.g. 5000"
              rules={amountRules}
            />
            <div>
              <Select
                name="billingCycle"
                label="Billing cycle"
                placeholder="Select billing cycle"
                options={billingCycleOptions}
                isRequird
              />
              <p className="mt-1 text-xs text-gray">
                Plan length: {billingCycleDurationLabels[selectedBillingCycle]}
              </p>
            </div>
            {selectedBillingCycle === "CUSTOM" && (
              <div>
                <DateRangePicker
                  name="customDateRange"
                  label="Custom date range"
                  isRequird
                />
              </div>
            )}
            <Input
              name="trialDays"
              label="Trial days"
              type="number"
              placeholder="e.g. 14"
              rules={wholeNumberRules}
            />
            <div className="md:col-span-2">
              <TextArea
                name="description"
                label="Description"
                rows={2}
                placeholder="Describe what this plan includes"
                rules={[
                  {
                    max: 500,
                    message: "Description must be 500 characters or less.",
                  },
                ]}
              />
            </div>
            <div className="flex flex-wrap items-center gap-6 md:col-span-2">
              <Checkbox name="isActive" label="Active plan" />
              <Checkbox name="isPublic" label="Available for schools" />
            </div>
          </div>
        </SectionCard>

        <SectionCard autoHeight>
          <PlanModulesSection
            modules={catalogResponse?.data ?? []}
            moduleKeys={moduleKeys}
            onModuleKeysChange={setModuleKeys}
            isLoading={isLoadingModules}
            error={modulesError}
            onRetry={() => void refetchModules()}
            disabled={isPending}
            showValidation={showModuleValidation}
          />
        </SectionCard>
      </Form>
    </div>
  );
}
