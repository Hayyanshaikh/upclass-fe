"use client";

import { useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import dayjs from "dayjs";
import { LuClock, LuPackage, LuRefreshCw } from "react-icons/lu";
import PageHeader from "@/components/shared/PageHeader";
import ErrorDialog from "@/components/shared/ErrorDialog";
import SuccessDialog from "@/components/shared/SuccessDialog";
import Button from "@/components/ui/Button";
import Loader from "@/components/ui/Loader";
import SectionCard from "@/components/ui/SectionCard";
import Select from "@/components/ui/Select";
import StatusBadge from "@/components/ui/StatusBadge";
import TagList from "@/components/ui/TagList";
import TextArea from "@/components/ui/TextArea";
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

const rupees = (amount: number) => `Rs. ${amount.toLocaleString("en-PK")}`;

const startAsOptions = [
  { label: "Active", value: "ACTIVE" },
  { label: "Trial", value: "TRIAL" },
];

const startAsLabel = (value: string) =>
  value === "TRIAL" ? "Trial" : "Active";

const daysUntil = (date: string) =>
  Math.max(dayjs(date).startOf("day").diff(dayjs().startOf("day"), "day"), 0);

export default function MyPlanPage() {
  const [form] = Form.useForm<RequestFormValues>();
  const selectedPlanId = Form.useWatch("planId", form);
  const selectedStatus = Form.useWatch("status", form) ?? "ACTIVE";
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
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
      : calculateSubscriptionEndDate(estimatedStart, selectedPlan.billingCycle, selectedPlan.customDays)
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
      setSuccessMessage(response.message);
    } catch (error) {
      const message = isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)?.message
        : undefined;
      setSubmitError(message ?? "Unable to submit subscription request.");
    }
  }

  if (!school?.id) {
    return (
      <div>
        <PageHeader title="My Plan" />
        <SectionCard autoHeight>
          <p className="text-sm text-gray">
            My Plan is available for school users only.
          </p>
        </SectionCard>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="My Plan" subtitle={school.name} />

      <ErrorDialog
        open={submitError !== null}
        message={submitError ?? ""}
        onClose={() => setSubmitError(null)}
      />
      <SuccessDialog
        open={successMessage !== null}
        message={successMessage ?? ""}
        onClose={() => setSuccessMessage(null)}
      />

      <div className="flex flex-col gap-4">
        <SectionCard autoHeight>
          {isLoading ? (
            <Loader tip="Loading plan..." fullscreen={false} size="small" />
          ) : planError ? (
            <div
              role="alert"
              className="flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
            >
              <span>Unable to load your plan.</span>
              <Button variant="link" onClick={() => void refetchPlan()}>
                Retry
              </Button>
            </div>
          ) : !subscription ? (
            <p className="text-sm text-gray">
              No plan assigned yet. Send a request to start your subscription.
            </p>
          ) : (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <LuPackage size={18} aria-hidden="true" />
                  </span>
                  <h3 className="truncate text-lg font-extrabold text-dark">
                    {subscription.planName}
                  </h3>
                  <StatusBadge
                    variant={subscriptionStatusVariant(subscription.status)}
                  >
                    {subscriptionStatusLabel(subscription.status)}
                  </StatusBadge>
                  <p className="text-lg font-extrabold text-dark">
                    {rupees(subscription.price)}
                    <span className="ml-1 text-xs font-medium text-gray">
                      {billingCycleUnitLabels[subscription.billingCycle] ??
                        billingCycleLabels[subscription.billingCycle]}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray">
                  <span>
                    Started{" "}
                    <span className="font-semibold text-dark">
                      {dayjs(subscription.startDate).format(DISPLAY_DATE)}
                    </span>
                  </span>
                  <span aria-hidden="true" className="h-3 w-px bg-border" />
                  <span>
                    {subscription.status === "GRACE" ||
                    subscription.status === "EXPIRED"
                      ? "Ended"
                      : subscription.status === "TRIAL"
                        ? "Trial ends"
                        : "Ends"}{" "}
                    <span className="font-semibold text-dark">
                      {validityEnd
                        ? dayjs(validityEnd).format(DISPLAY_DATE)
                        : "—"}
                    </span>
                  </span>
                  <span aria-hidden="true" className="h-3 w-px bg-border" />
                  <span>
                    {subscription.status === "GRACE"
                      ? "Grace left"
                      : subscription.status === "EXPIRED"
                        ? "Status"
                        : "Days left"}{" "}
                    <span
                      className={`font-semibold ${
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
                    </span>
                  </span>
                </div>
              </div>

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

              <div className="mt-3 flex items-start gap-2">
                <span className="mt-1 shrink-0 text-[11px] font-bold tracking-wide text-gray uppercase">
                  Modules
                </span>
                {includedModules.length > 0 ? (
                  <TagList tags={includedModules} />
                ) : (
                  <p className="text-sm text-gray">
                    No modules are active on this plan.
                  </p>
                )}
              </div>
            </div>
          )}
        </SectionCard>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          <SectionCard title="Renew or upgrade" autoHeight>
            {!canCreate ? (
              <p className="text-sm text-gray">
                Only school administrators can request a plan change.
              </p>
            ) : pendingRequest ? (
              <div className="flex items-start gap-3 rounded-lg border border-border bg-foreground px-4 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary/20 text-warning">
                  <LuClock size={16} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-dark">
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
                  <p className="mt-1 text-xs text-gray">
                    {startAsLabel(pendingRequest.startAs)} start requested on{" "}
                    {dayjs(pendingRequest.createdAt).format(DISPLAY_DATE)}.
                    Waiting for platform approval.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <p className="mb-4 text-sm text-gray">
                  Pick a plan for your school. It becomes active once the
                  platform team approves your request.
                </p>
                <Form
                  form={form}
                  layout="vertical"
                  requiredMark={false}
                  initialValues={{ status: "ACTIVE" }}
                  onFinish={(values) => void handleSubmit(values)}
                  className="space-y-4!"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
                    <Select
                      name="planId"
                      label="Plan"
                      placeholder={
                        isLoadingPlans ? "Loading plans…" : "Select a plan"
                      }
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
                  </div>
                  {selectedPlan && (
                    <div className="rounded-lg border border-border bg-foreground px-4 py-3">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-gray">Price</span>
                        <span className="font-semibold text-dark">
                          {rupees(selectedPlan.price)}
                          <span className="ml-1 text-xs font-medium text-gray">
                            {billingCycleUnitLabels[
                              selectedPlan.billingCycle
                            ] ?? ""}
                          </span>
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-3 text-sm">
                        <span className="text-gray">Billing cycle</span>
                        <span className="font-semibold text-dark">
                          {billingCycleLabels[selectedPlan.billingCycle] ?? "—"}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-3 text-sm">
                        <span className="text-gray">Start date</span>
                        <span className="font-semibold text-dark">
                          {estimatedStart.format(DISPLAY_DATE)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-3 text-sm">
                        <span className="text-gray">End date</span>
                        <span className="font-semibold text-dark">
                          {estimatedEnd?.format(DISPLAY_DATE)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-gray">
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
                    loading={isSubmitting}
                    className="w-full! sm:w-auto! sm:px-8!"
                  >
                    <LuRefreshCw size={16} aria-hidden="true" />
                    Send request
                  </Button>
                </Form>
              </>
            )}
          </SectionCard>

          <SectionCard title="My requests" autoHeight>
            {requestsError ? (
              <div
                role="alert"
                className="flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
              >
                <span>Unable to load your requests.</span>
                <Button variant="link" onClick={() => void refetchRequests()}>
                  Retry
                </Button>
              </div>
            ) : isLoadingRequests ? (
              <Loader
                tip="Loading requests..."
                fullscreen={false}
                size="small"
              />
            ) : requests.length === 0 ? (
              <p className="text-sm text-gray">No subscription requests yet.</p>
            ) : (
              <ul
                role="list"
                className="flex max-h-80 flex-col divide-y divide-border overflow-y-auto"
              >
                {requests.map((request) => (
                  <li key={request.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-dark">
                        {request.planName}
                      </span>
                      <StatusBadge
                        variant={subscriptionRequestStatusVariant(
                          request.status,
                        )}
                      >
                        {subscriptionRequestStatusLabel(request.status)}
                      </StatusBadge>
                    </div>
                    <p className="mt-1 text-xs text-gray">
                      {startAsLabel(request.startAs)} start · Requested on{" "}
                      {dayjs(request.createdAt).format(DISPLAY_DATE)}
                      {request.reviewedAt
                        ? ` · Reviewed on ${dayjs(request.reviewedAt).format(DISPLAY_DATE)}`
                        : ""}
                    </p>
                    {request.note && (
                      <p className="mt-1 text-xs text-gray">
                        Note: {request.note}
                      </p>
                    )}
                    {request.reviewNote && (
                      <p className="mt-1 text-xs text-gray">
                        Response: {request.reviewNote}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
