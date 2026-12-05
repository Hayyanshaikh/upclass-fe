export const billingCycleOptions = [
  { label: "Monthly", value: "MONTHLY" },
  { label: "Quarterly", value: "QUARTERLY" },
  { label: "Yearly", value: "YEARLY" },
  { label: "One-time", value: "ONE_TIME" },
  { label: "Custom days", value: "CUSTOM" },
];

export const billingCycleLabels: Record<string, string> = {
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  YEARLY: "Yearly",
  ONE_TIME: "One-time",
  CUSTOM: "Custom days",
};

export const billingCycleDurationLabels: Record<string, string> = {
  MONTHLY: "1 month",
  QUARTERLY: "3 months",
  YEARLY: "1 year",
  ONE_TIME: "10 years",
  CUSTOM: "Custom range",
};

export const billingCycleUnitLabels: Record<string, string> = {
  MONTHLY: "per month",
  QUARTERLY: "per quarter",
  YEARLY: "per year",
  ONE_TIME: "one-time",
  CUSTOM: "custom",
};