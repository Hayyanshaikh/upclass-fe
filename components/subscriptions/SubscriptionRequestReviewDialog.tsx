"use client";

import { useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import Dialog from "@/components/ui/Dialog";
import TextArea from "@/components/ui/TextArea";
import {
  useSubscriptionsControllerApproveRequest,
  useSubscriptionsControllerRejectRequest,
} from "@/app/api/endpoints";
import type { SubscriptionRequestDataDto } from "@/app/api/schemas";
import type { ReviewAction } from "@/types/subscription";

type SubscriptionRequestReviewDialogProps = {
  request: SubscriptionRequestDataDto | null;
  action: ReviewAction;
  onClose: () => void;
  onReviewed: (message: string) => void;
};

type ReviewFormValues = {
  reviewNote?: string;
};

export default function SubscriptionRequestReviewDialog({
  request,
  action,
  onClose,
  onReviewed,
}: SubscriptionRequestReviewDialogProps) {
  const [form] = Form.useForm<ReviewFormValues>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { mutateAsync: approveRequest, isPending: isApproving } =
    useSubscriptionsControllerApproveRequest();
  const { mutateAsync: rejectRequest, isPending: isRejecting } =
    useSubscriptionsControllerRejectRequest();
  const isPending = isApproving || isRejecting;
  const isApprove = action === "approve";

  function handleClose() {
    if (isPending) return;
    setSubmitError(null);
    form.resetFields();
    onClose();
  }

  async function handleConfirm() {
    if (!request || isPending) return;

    try {
      const values = await form.validateFields();
      const data = { reviewNote: values.reviewNote?.trim() || undefined };

      setSubmitError(null);
      if (isApprove) {
        await approveRequest({ id: request.id, data });
      } else {
        await rejectRequest({ id: request.id, data });
      }

      form.resetFields();
      onReviewed(
        isApprove
          ? "Request approved. The new plan is now active."
          : "Request rejected.",
      );
    } catch (error) {
      if (isAxiosError(error)) {
        const message = (
          error.response?.data as { message?: string } | undefined
        )?.message;
        setSubmitError(
          message ??
            `Unable to ${isApprove ? "approve" : "reject"} request.`,
        );
      }
    }
  }

  return (
    <Dialog
      open={request !== null}
      title={isApprove ? "Approve request?" : "Reject request?"}
      okText={isApprove ? "Approve" : "Reject"}
      cancelText="Cancel"
      confirmLoading={isPending}
      confirmDanger={!isApprove}
      onClose={handleClose}
      onConfirm={() => void handleConfirm()}
      width={480}
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-dark">
          {request
            ? `${request.schoolName} has requested the ${request.planName} plan.`
            : ""}
        </p>
        <p className="text-sm text-gray">
          {isApprove
            ? "Approving activates this plan immediately and replaces the current subscription."
            : "Rejecting keeps the current subscription unchanged."}
        </p>
        <Form form={form} layout="vertical" requiredMark={false}>
          <TextArea
            name="reviewNote"
            label={isApprove ? "Note to school (optional)" : "Reason (optional)"}
            rows={3}
            placeholder={
              isApprove
                ? "e.g. Payment received, plan activated."
                : "e.g. Payment not received yet."
            }
            rules={[
              {
                max: 500,
                message: "Note must be 500 characters or less.",
              },
            ]}
          />
        </Form>
        {submitError && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {submitError}
          </p>
        )}
      </div>
    </Dialog>
  );
}