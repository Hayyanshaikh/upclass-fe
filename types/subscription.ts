export type ReviewAction = "approve" | "reject";

export type AssignSubscriptionFormValues = {
  planId: string;
  status: "TRIAL" | "ACTIVE";
  note?: string;
};