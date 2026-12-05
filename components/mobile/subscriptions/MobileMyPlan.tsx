"use client";

import { useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import dayjs from "dayjs";
import { LuClock, LuPackage, LuRefreshCw } from "react-icons/lu";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import StatusBadge from "@/components/ui/StatusBadge";
import TagList from "@/components/ui/TagList";
import TextArea from "@/components/ui/TextArea";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobileSection from "@/components/mobile/ui/MobileSection";
import { DISPLAY_DATE } from "@/constants/date-formats";
import { billingCycleLabels, billingCycleUnitLabels } from "@/constants/plans";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useSchoolSubscription } from "@/hooks/useSchoolSubscription";
import {
  usePlansControllerLookup,
  usePlansControllerModuleCatalog,
  useSubscriptionsControllerCreateRequest,
  useSubscriptionsControllerMyPlan,
  useSubscriptionsControllerMyRequests,
} from "@/app/api/endpoints";
import {
  calculateSubscriptionEndDate,
  subscriptionRequestStatusLabel,
  subscriptionRequestStatusVariant,
  subscriptionStatusLabel,
  subscriptionStatusVariant,
} from "@/utils/subscription";

type RequestFormValues = {
  planId: string;
  status: "TRIAL" | "ACTIVE";
  note?: string;
};

type Feedback = {
  tone: "success" | "error";
  title?: string;
  message: string;
};

const rupees = (amount: number) => `Rs. ${amount.toLocaleString("en-PK")}`;

const startAsOptions = [
  { label: "Active", value: "ACTIVE" },
  { label: "Trial", value: "TRIAL" },
];

const startAsLabel = (value: string) =>
  value === "TRIAL" ? "Trial" : "Active";

const daysUntil = (date: string) =>
  Math.max(dayjs(date).startOf("day").diff(dayjs().startOf("day"), "day"), 0);

export default function MobileMyPlan() {
  const [form] = Form.useForm<RequestFormValues>();
  const selectedPlanId = Form.useWatch("planId", form);
  const selectedStatus = Form.useWatch("status", form) ?? "ACTIVE";
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const { user, school } = useSchoolSubscription();
  const { canCreate } = useRolePermission("subscriptions");
  const canLookupPlans =
    user?.role?.permissions?.some(
      (permission) => permission.key === "plans.lookup",
    ) ?? false;

  const {
    data: planResponse,
    isLoading,
    isError: planError,
    refetch: refetchPlan,
  } = useSubscriptionsControllerMyPlan({
    query: {
      refetchOnMount: "always",
      enabled: Boolean(school?.id),
    },
  });
  const {
    data: requestsResponse,
    error: requestsError,
    isLoading: isLoadingRequests,
    refetch: refetchRequests,
  } = useSubscriptionsControllerMyRequests(
    { limit: 10, offset: 0 },
    { query: { enabled: Boolean(school?.id) } },
  );
  const { data: plansResponse, isLoading: isLoadingPlans } =
    usePlansControllerLookup({ query: { enabled: canLookupPlans } });
  const { data: catalogResponse } = usePlansControllerModuleCatalog({
    query: { enabled: canLookupPlans },
  });
  const { mutateAsync: createRequest, isPending: isSubmitting } =
    useSubscriptionsControllerCreateRequest();

  const subscription = planResponse?.data.subscription ?? null;
  const requests = requestsResponse?.data ?? [];
  const pendingRequest =
    requests.find((request) => request.status === "PENDING") ?? null;

  const moduleNames = new Map(
    (catalogResponse?.data ?? []).map((item) => [item.key, item.name]),
  );
  const includedModules = (subscription?.modules ?? [])
    .map((key) => moduleNames.get(key))
    .filter((name): name is string => Boolean(name));

  const selectedPlan =
    (plansResponse?.data ?? []).find((plan) => plan.id === selectedPlanId) ??
    null;
  const planOptions = (plansResponse?.data ?? []).map((plan) => ({
    label: plan.name,
    value: plan.id,
  }));
  const estimatedStart = dayjs();
  const estimatedEnd = selectedPlan
    ? selectedStatus === "TRIAL"
      ? estimatedStart.add(selectedPlan.trialDays || 14, "day")
      : calculateSubscriptionEndDate(estimatedStart, selectedPlan.billingCycle)
    : null;

  const validityEnd = subscription
    ? subscription.status === "TRIAL"
      ? (subscription.trialEndsAt ?? subscription.endDate)
      : subscription.endDate
    : null;
  const countdownEnd =
    subscription?.status === "GRACE"
      ? subscription.graceEndsAt
      : subscription?.status === "EXPIRED"
        ? null
        : validityEnd;
  const daysRemaining = countdownEnd ? daysUntil(countdownEnd) : 0;

  async function handleSubmit(values: RequestFormValues) {
    if (isSubmitting) return;

    try {
      const response = await createRequest({
        data: {
          planId: values.planId,
          status: values.status,
          note: values.note?.trim() || undefined,
        },
      });

      form.resetFields();
      await Promise.all([refetchPlan(), refetchRequests()]);
      setFeedback({
        tone: "success",
        title: "Request sent",
        message: response.message,
      });
    } catch (error) {
      const message = isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)?.message
        : undefined;
      setFeedback({
        tone: "error",
        title: "Unable to send request",
        message: message ?? "Unable to submit subscription request.",
      });
    }
  }

  if (!school?.id) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-lg font-bold text-dark">My Plan</h1>
        <p className="rounded-lg border border-border bg-background p-4 text-sm text-gray">
          My Plan is available for school users only.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-lg font-bold text-dark">My Plan</h1>
        <p className="mt-0.5 truncate text-xs text-gray">{school.name}</p>
      </div>

      <MobileSection title="Current plan">
        {isLoading ? (
          <div className="flex flex-col gap-3" aria-hidden="true">
            <div className="h-10 animate-pulse rounded bg-foreground" />
            <div className="h-16 animate-pulse rounded bg-foreground" />
          </div>
        ) : planError ? (
          <div className="flex items-center justify-between gap-3 rounded-md bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">
            <span>Unable to load your plan.</span>
            <Button variant="link" onClick={() => void refetchPlan()}>
              Retry
            </Button>
          </div>
        ) : !subscription ? (
          <p className="text-sm leading-5 text-gray">
            No plan assigned yet. Send a request to start your subscription.
          </p>
        ) : (
          <>
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
              >
                <LuPackage size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-base font-extrabold text-dark">
                    {subscription.planName}
                  </p>
                  <StatusBadge
                    variant={subscriptionStatusVariant(subscription.status)}
                  >
                    {subscriptionStatusLabel(subscription.status)}
                  </StatusBadge>
                </div>
                <p className="mt-1 text-sm font-extrabold text-dark">
                  {rupees(subscription.price)}
                  <span className="ml-1 text-xs font-medium text-gray">
                    {billingCycleUnitLabels[subscription.billingCycle] ??
                      billingCycleLabels[subscription.billingCycle]}
                  </span>
                </p>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3">
              <div>
                <dt className="text-xs text-gray">Started</dt>
                <dd className="mt-0.5 text-sm font-semibold text-dark">
                  {dayjs(subscription.startDate).format(DISPLAY_DATE)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray">
                  {subscription.status === "GRACE" ||
                  subscription.status === "EXPIRED"
                    ? "Ended"
                    : subscription.status === "TRIAL"
                      ? "Trial ends"
                      : "Ends"}
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-dark">
                  {validityEnd ? dayjs(validityEnd).format(DISPLAY_DATE) : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray">
                  {subscription.status === "GRACE"
                    ? "Grace left"
                    : subscription.status === "EXPIRED"
                      ? "Status"
                      : "Days left"}
                </dt>
                <dd
                  className={`mt-0.5 text-sm font-semibold ${
                    subscription.status === "GRACE"
                      ? "text-warning"
                      : subscription.status === "EXPIRED"
                        ? "text-danger"
                        : "text-dark"
                  }`}
                >
                  {subscription.status === "EXPIRED"
                    ? "Expired"
                    : `${daysRemaining} days`}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray">Billing</dt>
                <dd className="mt-0.5 text-sm font-semibold text-dark">
                  {billingCycleLabels[subscription.billingCycle] ?? "—"}
                </dd>
              </div>
            </dl>

            {subscription.status === "GRACE" && (
              <p className="mt-3 flex items-start gap-2 rounded-md bg-secondary/20 px-3 py-2 text-xs font-semibold text-warning">
                <LuClock
                  size={14}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0"
                />
                Your plan has expired. Send a renewal request before the grace
                period ends to avoid losing access.
              </p>
            )}
            {subscription.status === "EXPIRED" && (
              <p className="mt-3 rounded-md bg-danger/10 px-3 py-2 text-xs font-semibold text-danger">
                Your plan has expired. Sellable modules are locked until a new
                plan is approved.
              </p>
            )}

            <div className="mt-4 border-t border-border pt-3">
              <p className="text-xs font-semibold text-gray">Modules</p>
              <div className="mt-2">
                {includedModules.length > 0 ? (
                  <TagList tags={includedModules} />
                ) : (
                  <p className="text-sm text-gray">
                    No modules are active on this plan.
                  </p>
                )}
              </div>
            </div>
          </>
        )}
      </MobileSection>

      <MobileSection title="Renew or upgrade">
        {!canCreate ? (
          <p className="text-sm leading-5 text-gray">
            Only school administrators can request a plan change.
          </p>
        ) : pendingRequest ? (
          <div className="flex items-start gap-3 rounded-lg border border-border bg-foreground p-3">
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary/20 text-warning"
            >
              <LuClock size={16} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-dark">
                  {pendingRequest.planName}
                </span>
                <StatusBadge
                  variant={subscriptionRequestStatusVariant(
                    pendingRequest.status,
                  )}
                >
                  {subscriptionRequestStatusLabel(pendingRequest.status)}
                </StatusBadge>
              </div>
              <p className="mt-1 text-xs leading-5 text-gray">
                {startAsLabel(pendingRequest.startAs)} start requested on{" "}
                {dayjs(pendingRequest.createdAt).format(DISPLAY_DATE)}. Waiting
                for platform approval.
              </p>
            </div>
          </div>
        ) : (
          <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            initialValues={{ status: "ACTIVE" }}
            onFinish={(values) => void handleSubmit(values)}
            className="flex flex-col gap-4 [&_.ant-form-item]:mb-0"
          >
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
              options={startAsOptions}
              isRequird
            />

            {selectedPlan && (
              <div className="rounded-lg border border-border bg-foreground p-3">
                <dl className="flex flex-col gap-2 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-gray">Price</dt>
                    <dd className="font-semibold text-dark">
                      {rupees(selectedPlan.price)}
                      <span className="ml-1 text-xs font-medium text-gray">
                        {billingCycleUnitLabels[selectedPlan.billingCycle] ??
                          ""}
                      </span>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-gray">Billing cycle</dt>
                    <dd className="font-semibold text-dark">
                      {billingCycleLabels[selectedPlan.billingCycle] ?? "—"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-gray">Start date</dt>
                    <dd className="font-semibold text-dark">
                      {estimatedStart.format(DISPLAY_DATE)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-gray">End date</dt>
                    <dd className="font-semibold text-dark">
                      {estimatedEnd?.format(DISPLAY_DATE)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-2 text-xs leading-5 text-gray">
                  Estimated dates — the plan starts on the approval day.
                </p>
              </div>
            )}

            <TextArea
              name="note"
              label="Note (optional)"
              rows={2}
              placeholder="e.g. We want to upgrade from next month."
              rules={[
                {
                  max: 500,
                  message: "Note must be 500 characters or less.",
                },
              ]}
            />

            <Button
              type="submit"
              fullWidth
              loading={isSubmitting}
              className="min-h-12! gap-2 font-bold"
            >
              <LuRefreshCw size={16} aria-hidden="true" />
              Send request
            </Button>
          </Form>
        )}
      </MobileSection>

      <MobileSection title="My requests">
        {requestsError ? (
          <div className="flex items-center justify-between gap-3 rounded-md bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">
            <span>Unable to load your requests.</span>
            <Button variant="link" onClick={() => void refetchRequests()}>
              Retry
            </Button>
          </div>
        ) : isLoadingRequests ? (
          <div className="flex flex-col gap-3" aria-hidden="true">
            <div className="h-12 animate-pulse rounded bg-foreground" />
            <div className="h-12 animate-pulse rounded bg-foreground" />
          </div>
        ) : requests.length === 0 ? (
          <p className="text-sm text-gray">No subscription requests yet.</p>
        ) : (
          <ul role="list" className="flex flex-col divide-y divide-border">
            {requests.map((request) => (
              <li key={request.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-dark">
                    {request.planName}
                  </span>
                  <StatusBadge
                    variant={subscriptionRequestStatusVariant(request.status)}
                  >
                    {subscriptionRequestStatusLabel(request.status)}
                  </StatusBadge>
                </div>
                <p className="mt-1 text-xs leading-5 text-gray">
                  {startAsLabel(request.startAs)} start · Requested on{" "}
                  {dayjs(request.createdAt).format(DISPLAY_DATE)}
                  {request.reviewedAt
                    ? ` · Reviewed on ${dayjs(request.reviewedAt).format(DISPLAY_DATE)}`
                    : ""}
                </p>
                {request.note && (
                  <p className="mt-1 text-xs leading-5 text-gray">
                    Note: {request.note}
                  </p>
                )}
                {request.reviewNote && (
                  <p className="mt-1 text-xs leading-5 text-gray">
                    Response: {request.reviewNote}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </MobileSection>

      <MobileFeedbackDialog
        open={feedback !== null}
        tone={feedback?.tone ?? "success"}
        title={feedback?.title}
        message={feedback?.message ?? ""}
        onClose={() => setFeedback(null)}
      />
    </div>
  );
}
