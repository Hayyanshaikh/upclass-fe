"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import { LuCheck } from "react-icons/lu";
import Button from "@/components/ui/Button";
import Switch from "@/components/ui/Switch";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import { useExamsControllerPublish } from "@/app/api/endpoints";
import type {
  ExamDto,
  ExamResultsSummaryDto,
} from "@/app/api/schemas";

type MobilePublishResultsSheetProps = {
  open: boolean;
  exam: ExamDto;
  summary?: ExamResultsSummaryDto;
  onClose: () => void;
  onPublished: (message: string) => void | Promise<void>;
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

export default function MobilePublishResultsSheet({
  open,
  exam,
  summary,
  onClose,
  onPublished,
}: MobilePublishResultsSheetProps) {
  const [form] = Form.useForm<{ notifyParents: boolean }>();
  const { mutateAsync: publishResults } = useExamsControllerPublish();
  const [isPublishing, setIsPublishing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({ notifyParents: exam.notifyParents });
  }, [open, exam.notifyParents, form]);

  const notifyParents =
    Form.useWatch("notifyParents", form) ?? exam.notifyParents;

  function handleClose() {
    if (isPublishing) return;
    setErrorMessage(null);
    onClose();
  }

  async function handlePublish() {
    if (isPublishing) return;
    setIsPublishing(true);
    setErrorMessage(null);
    try {
      const values = form.getFieldsValue() as { notifyParents?: boolean };
      const response = await publishResults({
        id: exam.id,
        data: {
          notifyParents: Boolean(values.notifyParents ?? exam.notifyParents),
        },
      });
      await onPublished(response.message);
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Unable to publish results."),
      );
    } finally {
      setIsPublishing(false);
    }
  }

  return (
    <MobileSheet
      open={open}
      onClose={handleClose}
      title="Publish results"
      closeLabel="Close publish results"
    >
      <Form form={form} component={false} />

      <div className="mt-2 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-1">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-success/10 text-success"
          >
            <LuCheck size={24} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-dark">Publish results?</h3>
            <p className="truncate text-xs text-gray">{exam.name}</p>
          </div>
        </div>

        {summary ? (
          <p className="text-sm leading-5 text-gray">
            Class {summary.className} · {exam.name}. {summary.passed} students
            passed and {summary.failed} failed. After publishing, marks are
            locked and only the super admin can edit them.
          </p>
        ) : (
          <p className="text-sm leading-5 text-gray">
            {exam.name}. After publishing, marks are locked and only the super
            admin can edit them.
          </p>
        )}

        <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-dark">Notify parents</p>
            <p className="mt-0.5 text-xs leading-5 text-gray">
              Send result notifications when published.
            </p>
          </div>
          <Switch
            checked={Boolean(notifyParents)}
            ariaLabel="Notify parents"
            disabled={isPublishing}
            onChange={(checked) => {
              form.setFieldValue("notifyParents", checked);
              if (errorMessage) setErrorMessage(null);
            }}
          />
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="rounded-md bg-danger/10 px-3 py-2 text-sm font-semibold text-danger"
          >
            {errorMessage}
          </p>
        )}
      </div>

      <div className="mt-3 flex shrink-0 items-center gap-2 border-t border-border pt-3">
        <Button
          fullWidth
          variant="secondary"
          disabled={isPublishing}
          onClick={handleClose}
        >
          Cancel
        </Button>
        <Button
          fullWidth
          loading={isPublishing}
          onClick={() => void handlePublish()}
        >
          Publish results
        </Button>
      </div>
    </MobileSheet>
  );
}
