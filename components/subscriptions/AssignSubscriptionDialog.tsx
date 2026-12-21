"use client";

import { useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import dayjs from "dayjs";
import { LuClock } from "react-icons/lu";
import Dialog from "@/components/ui/Dialog";
import Loader from "@/components/ui/Loader";
import Select from "@/components/ui/Select";
import StatusBadge from "@/components/ui/StatusBadge";
import TextArea from "@/components/ui/TextArea";
import { DISPLAY_DATE } from "@/constants/date-formats";
import {
  billingCycleDurationLabels,
  billingCycleLabels,
} from "@/constants/plans";
import {
  usePlansControllerLookup,
  useSubscriptionsControllerAssign,
  useSubscriptionsControllerSchoolHistory,
} from "@/app/api/endpoints";
import {
  calculateSubscriptionEndDate,
  subscriptionStatusLabel,
  subscriptionStatusVariant,
} from "@/utils/subscription";
import type { SchoolDto } from "@/app/api/schemas";
import type { AssignSubscriptionFormValues } from "@/types/subscription";

type AssignSubscriptionDialogProps = {
  school: SchoolDto;
  onClose: () => void;
  onAssigned: () => Promise<unknown> | void;
  onSuccess: (message: string) => void;
};

const statusOptions = [
  { label: "Active", value: "ACTIVE" },
  { label: "Trial", value: "TRIAL" },
];

export default function AssignSubscriptionDialog({
  school,
  onClose,
  onAssigned,
  onSuccess,
}: AssignSubscriptionDialogProps) {
  const [form] = Form.useForm<AssignSubscriptionFormValues>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const selectedPlanId = Form.useWatch("planId", form);
  const selectedStatus = Form.useWatch("status", form) ?? "ACTIVE";
  const { data: plansResponse, isLoading: isLoadingPlans } =
    usePlansControllerLookup();
  const { data: historyResponse, isFetching: isLoadingHistory } =
    useSubscriptionsControllerSchoolHistory(school.id);
  const { mutateAsync: assignSubscription, isPending } =
    useSubscriptionsControllerAssign();

  const current = school.subscription;
  const planOptions = (plansResponse?.data ?? []).map((plan) => ({
    label: plan.name,
    value: plan.id,
  }));
  const history = historyResponse?.data ?? [];
  const selectedPlan =
    (plansResponse?.data ?? []).find((plan) => plan.id === selectedPlanId) ??
    null;
  const estimatedStart = (selectedPlan as any)?.customStartDate
    ? dayjs((selectedPlan as any).customStartDate)
    : dayjs();
  const estimatedEnd = selectedPlan
    ? selectedStatus === "TRIAL"
      ? estimatedStart.add(selectedPlan.trialDays || 14, "day")
      : (selectedPlan as any).customEndDate
        ? dayjs((selectedPlan as any).customEndDate)
        : calculateSubscriptionEndDate(
            estimatedStart,
            selectedPlan.billingCycle,
            (selectedPlan as any).customDays,
          )
    : null;

  async function handleConfirm() {
    if (isPending) return;

    try {
      const values = await form.validateFields();
      setSubmitError(null);

      await assignSubscription({
        data: {
          schoolId: school.id,
          planId: values.planId,
          status: values.status,
          note: values.note?.trim() || undefined,
        },
      });

      await onAssigned();
      form.resetFields();
      onSuccess("Subscription assigned successfully.");
    } catch (error) {
      if (isAxiosError(error)) {
        const message = (
          error.response?.data as { message?: string } | undefined
        )?.message;
        setSubmitError(message ?? "Unable to assign subscription.");
      }
    }
  }

  return (
    <Dialog
      open
      title="School subscription"
      okText="Assign plan"
      cancelText="Close"
      confirmLoading={isPending}
      onClose={() => {
        if (!isPending) onClose();
      }}
      onConfirm={() => void handleConfirm()}
      width={600}
    >
      <div className="flex flex-col gap-5">
        <div className="rounded-lg border border-border bg-foreground px-4 py-3">
          <p className="font-bold text-dark">{school.name}</p>
          {current ? (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray">
              <StatusBadge variant={subscriptionStatusVariant(current.status)}>
                {subscriptionStatusLabel(current.status)}
              </StatusBadge>
              <span>{current.planName}</span>
              <span className="text-xs">
                Ends {dayjs(current.endDate).format(DISPLAY_DATE)}
              </span>
            </div>
          ) : (
            <p className="mt-1 text-sm text-gray">No subscription plan yet.</p>
          )}
        </div>

        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          initialValues={{ status: "ACTIVE" }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mb-4">
            <Select
              name="planId"
              label="Plan"
              placeholder={isLoadingPlans ? "Loading plans…" : "Select a plan"}
              options={planOptions}
              loading={isLoadingPlans}
              isRequird
              showSearch
            />
            <Select
              name="status"
              label="Start as"
              placeholder="Select status"
              options={statusOptions}
              isRequird
            />
          </div>
          {selectedPlan && (
            <div className="mb-4 rounded-md border border-border bg-foreground px-4 py-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-gray">Billing cycle</span>
                <span className="font-semibold text-dark">
                  {billingCycleLabels[selectedPlan.billingCycle]} ·{" "}
                  {billingCycleDurationLabels[selectedPlan.billingCycle]}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="text-gray">Start date</span>
                <span className="font-semibold text-dark">
                  {estimatedStart.format(DISPLAY_DATE)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="text-gray">End date</span>
                <span className="font-semibold text-dark">
                  {estimatedEnd?.format(DISPLAY_DATE)}
                </span>
              </div>
            </div>
          )}
          <TextArea
            name="note"
            label="Note (optional)"
            rows={2}
            placeholder="e.g. Payment received in cash."
            rules={[
              { max: 500, message: "Note must be 500 characters or less." },
            ]}
          />
        </Form>

        {submitError && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {submitError}
          </p>
        )}

        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-dark">
            <LuClock size={16} aria-hidden="true" />
            Subscription history
          </h3>
          {isLoadingHistory ? (
            <Loader tip="Loading history..." fullscreen={false} size="small" />
          ) : history.length === 0 ? (
            <p className="text-sm text-gray">No subscriptions recorded yet.</p>
          ) : (
            <ul
              role="list"
              className="flex max-h-52 flex-col divide-y divide-border overflow-y-auto rounded-lg border border-border"
            >
              {history.map((item) => (
                <li key={item.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-dark">
                      {item.planName}
                    </span>
                    <StatusBadge
                      variant={subscriptionStatusVariant(item.status)}
                    >
                      {subscriptionStatusLabel(item.status)}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-xs text-gray">
                    {dayjs(item.startDate).format(DISPLAY_DATE)} –{" "}
                    {dayjs(item.endDate).format(DISPLAY_DATE)}
                  </p>
                  {item.notes && (
                    <p className="mt-1 text-xs text-gray">{item.notes}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Dialog>
  );
}
