"use client";

import { useEffect } from "react";
import { Form } from "antd";
import dayjs from "dayjs";
import type { Dayjs } from "dayjs";
import Button from "@/components/ui/Button";
import DatePicker from "@/components/ui/DatePicker";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import TimePicker from "@/components/ui/TimePicker";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import { examDateSheetDefaults } from "@/constants/exam-form";
import { useSubjectDropdown } from "@/hooks/useSubjectDropdown";

export type ExamDateSheetValues = {
  subjectId: string;
  date: Dayjs;
  startTime: Dayjs;
  totalMarks: number;
  passingMarks: number;
};

type MobileExamDateSheetFormProps = {
  open: boolean;
  initialValues?: ExamDateSheetValues;
  minDate?: Dayjs;
  maxDate?: Dayjs;
  onClose: () => void;
  onSave: (values: ExamDateSheetValues) => void;
};

export default function MobileExamDateSheetForm({
  open,
  initialValues,
  minDate,
  maxDate,
  onClose,
  onSave,
}: MobileExamDateSheetFormProps) {
  const [form] = Form.useForm<ExamDateSheetValues>();
  const { options: subjectOptions, isLoading: subjectsLoading } =
    useSubjectDropdown();

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(
      initialValues ?? {
        totalMarks: examDateSheetDefaults.totalMarks,
        passingMarks: examDateSheetDefaults.passingMarks,
      },
    );
  }, [open, initialValues, form]);

  function handleFinish(values: ExamDateSheetValues) {
    onSave({
      subjectId: values.subjectId,
      date: values.date,
      startTime: values.startTime,
      totalMarks: Number(values.totalMarks),
      passingMarks: Number(values.passingMarks),
    });
  }

  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title={initialValues ? "Edit subject" : "Add subject"}
      closeLabel="Close subject form"
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        scrollToFirstError
        requiredMark={false}
        className="mt-4 flex min-h-0 flex-1 flex-col"
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-1 [&_.ant-form-item]:mb-0">
          <Select
            name="subjectId"
            label="Subject"
            placeholder="Select subject"
            options={subjectOptions}
            loading={subjectsLoading}
            showSearch
            isRequird
          />
          <div className="grid grid-cols-2 gap-3">
            <DatePicker
              name="date"
              label="Date"
              isRequird
              minDate={minDate}
              maxDate={maxDate}
              rules={[
                {
                  validator: (_, value) => {
                    if (!value || !minDate || !maxDate) {
                      return Promise.resolve();
                    }
                    const day = dayjs(value).startOf("day");
                    if (
                      day.isBefore(dayjs(minDate).startOf("day")) ||
                      day.isAfter(dayjs(maxDate).startOf("day"))
                    ) {
                      return Promise.reject(
                        new Error(
                          "Date must be between the exam start and end dates.",
                        ),
                      );
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            />
            <TimePicker name="startTime" label="Start time" isRequird />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              name="totalMarks"
              label="Total marks"
              type="number"
              placeholder="100"
              isRequird
              rules={[{ pattern: /^\d+$/, message: "Enter a whole number." }]}
            />
            <Input
              name="passingMarks"
              label="Passing marks"
              type="number"
              placeholder="40"
              isRequird
              rules={[{ pattern: /^\d+$/, message: "Enter a whole number." }]}
            />
          </div>
        </div>

        <div className="mt-3 flex shrink-0 items-center gap-2 border-t border-border pt-3">
          <Button fullWidth variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button fullWidth type="submit">
            {initialValues ? "Save" : "Add"}
          </Button>
        </div>
      </Form>
    </MobileSheet>
  );
}
