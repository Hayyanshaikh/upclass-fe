"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import { LuCheck } from "react-icons/lu";
import Dialog from "@/components/ui/Dialog";
import Checkbox from "@/components/ui/Checkbox";
import ErrorDialog from "@/components/shared/ErrorDialog";
import SuccessDialog from "@/components/shared/SuccessDialog";
import { useExamsControllerPublish } from "@/app/api/endpoints";
import type { PublishResultsDialogProps } from "@/types/exam-results";

export default function PublishResultsDialog({
  exam,
  summary,
  open,
  onClose,
  afterClose,
  onPublished,
}: PublishResultsDialogProps) {
  const [form] = Form.useForm();
  const { mutateAsync: publishResults } = useExamsControllerPublish();
  const [isPublishing, setIsPublishing] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({ notifyParents: exam.notifyParents });
  }, [open, exam.notifyParents, form]);

  async function handleConfirm() {
    if (isPublishing) return;
    setIsPublishing(true);
    setErrorMessage(null);
    try {
      const values = form.getFieldsValue() as { notifyParents?: boolean };
      const response = await publishResults({
        id: exam.id,
        data: { notifyParents: Boolean(values.notifyParents) },
      });
      await onPublished?.(response.message);
      setSuccessMessage(response.message);
    } catch (caught) {
      const body = isAxiosError(caught)
        ? (caught.response?.data as
            | { message?: string; data?: { errors?: string[] } }
            | undefined)
        : undefined;
      setErrorMessage(
        body?.data?.errors?.[0] ??
          body?.message ??
          (caught instanceof Error
            ? caught.message
            : "Unable to publish results."),
      );
    } finally {
      setIsPublishing(false);
    }
  }

  function closeSuccess() {
    setSuccessMessage(null);
    onClose();
  }

  return (
    <>
      <Dialog
        open={open}
        title={
          <div className="flex items-center gap-4">
            <span className="flex size-14 items-center justify-center rounded-full bg-success/10 text-success">
              <LuCheck className="size-6" aria-hidden="true" />
            </span>
            <span className="text-xl font-bold text-dark">
              Publish results?
            </span>
          </div>
        }
        onClose={onClose}
        afterClose={afterClose}
        onConfirm={() => void handleConfirm()}
        confirmLoading={isPublishing}
        okText="Publish results"
        cancelText="Cancel"
      >
        {summary ? (
          <p className="text-sm leading-relaxed text-gray">
            Class {summary.className} · {exam.name}. {summary.passed} students
            passed and {summary.failed} failed. After publishing, marks are
            locked and only the super admin can edit them.
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-gray">
            {exam.name}. After publishing, marks are locked and only the super
            admin can edit them.
          </p>
        )}
        <Form
          form={form}
          className="mt-6!"
          initialValues={{ notifyParents: exam.notifyParents }}
        >
          <Checkbox name="notifyParents" label="Notify parents" />
        </Form>
      </Dialog>

      <SuccessDialog
        open={successMessage !== null}
        message={successMessage ?? ""}
        onClose={closeSuccess}
      />
      <ErrorDialog
        open={errorMessage !== null}
        message={errorMessage ?? ""}
        onClose={() => setErrorMessage(null)}
      />
    </>
  );
}
