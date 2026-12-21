"use client";

import { useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import dayjs from "dayjs";
import { LuClock } from "react-icons/lu";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import StatusBadge from "@/components/ui/StatusBadge";
import TextArea from "@/components/ui/TextArea";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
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

type MobileAssignSubscriptionFormProps = {
  school: SchoolDto;
  onClose: () => void;
  onAssigned: () => Promise<unknown> | void;
  onSuccess: (message: string) => void;
};

const statusOptions = [
  { label: "Active", value: "ACTIVE" },
  { label: "Trial", value: "TRIAL" },
];

export default function MobileAssignSubscriptionForm({
  school,
  onClose,
  onAssigned,
  onSuccess,
}: MobileAssignSubscriptionFormProps) {
  const [form] = Form.useForm<AssignSubscriptionFormValues>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const selectedPlanId = Form.useWatch("planId", form);
  const selectedStatus = Form.useWatch("status", form) ?? "ACTIVE";

  const { data: plansResponse, isLoading: isPlansLoading } =
    usePlansControllerLookup();
  const { data: historyResponse, isFetching: isHistoryLoading } =
    useSubscriptionsControllerSchoolHistory(school.id);
  const { mutateAsync: assignSubscription, isPending } =
    useSubscriptionsControllerAssign();

  const current = school.subscription;
  const plans = plansResponse?.data ?? [];
  const planOptions = plans.map((plan) => ({
    label: plan.name,
    value: plan.id,
  }));
  const history = historyResponse?.data ?? [];
  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId) ?? null;
  const estimatedStart = selectedPlan?.customStartDate
    ? dayjs(selectedPlan.customStartDate)
    : dayjs();
  const estimatedEnd = selectedPlan
    ? selectedStatus === "TRIAL"
      ? estimatedStart.add(selectedPlan.trialDays || 14, "day")
      : selectedPlan.customEndDate
        ? dayjs(selectedPlan.customEndDate)
        : calculateSubscriptionEndDate(
            estimatedStart,
            selectedPlan.billingCycle,
            selectedPlan.customDays,
          )
    : null;

  function handleClose() {
    if (isPending) return;
    onClose();
  }

  async function handleSubmit() {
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
    <MobileSheet open onClose={handleClose} title="Assign package">
      <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4">
        <div className="rounded-lg border border-border bg-foreground px-3 py-2.5">
          <p className="text-sm font-bold text-dark">{school.name}</p>
          {current ? (
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-gray">
              <StatusBadge variant={subscriptionStatusVariant(current.status)}>
                {subscriptionStatusLabel(current.status)}
              </StatusBadge>
              <span className="font-semibold text-dark">{current.planName}</span>
              <span>ends {dayjs(current.endDate).format(DISPLAY_DATE)}</span>
            </div>
          ) : (
            <p className="mt-1 text-xs text-gray">No subscription plan yet.</p>
          )}
        </div>

        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          initialValues={{ status: "ACTIVE" }}
          onValuesChange={() => setSubmitError(null)}
          className="mt-4 flex flex-col gap-3 [&_.ant-form-item]:mb-0"
        >
          <Select
            name="planId"
            label="Package"
            placeholder={isPlansLoading ? "Loading plans…" : "Select a plan"}
            options={planOptions}
            loading={isPlansLoading}
            showSearch
            isRequird
          />
          <Select
            name="status"
            label="Start as"
            placeholder="Select status"
            options={statusOptions}
            isRequird
          />

          {selectedPlan && (
            <dl className="rounded-lg border border-border bg-foreground px-3 py-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-gray">Billing cycle</dt>
                <dd className="font-semibold text-dark">
                  {billingCycleLabels[selectedPlan.billingCycle]} ·{" "}
                  {billingCycleDurationLabels[selectedPlan.billingCycle]}
                </dd>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <dt className="text-gray">Start date</dt>
                <dd className="font-semibold text-dark">
                  {estimatedStart.format(DISPLAY_DATE)}
                </dd>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <dt className="text-gray">End date</dt>
                <dd className="font-semibold text-dark">
                  {estimatedEnd?.format(DISPLAY_DATE)}
                </dd>
              </div>
            </dl>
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
          <p role="alert" className="mt-3 text-sm font-semibold text-danger">
            {submitError}
          </p>
        )}

        <div className="mt-4">
          <h3 className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-dark">
            <LuClock size={14} aria-hidden="true" />
            Subscription history
          </h3>
          {isHistoryLoading ? (
            <p className="text-xs text-gray">Loading history…</p>
          ) : history.length === 0 ? (
            <p className="text-xs text-gray">No subscriptions recorded yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
              {history.map((item) => (
                <li key={item.id} className="px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-dark">
                      {item.planName}
                    </span>
                    <StatusBadge
                      variant={subscriptionStatusVariant(item.status)}
                    >
                      {subscriptionStatusLabel(item.status)}
                    </StatusBadge>
                  </div>
                  <p className="mt-0.5 text-[11px] text-gray">
                    {dayjs(item.startDate).format(DISPLAY_DATE)} –{" "}
                    {dayjs(item.endDate).format(DISPLAY_DATE)}
                  </p>
                  {item.notes && (
                    <p className="mt-0.5 text-[11px] text-gray">{item.notes}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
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
          disabled={isPlansLoading}
          onClick={() => void handleSubmit()}
        >
          Assign package
        </Button>
      </div>
    </MobileSheet>
  );
}
