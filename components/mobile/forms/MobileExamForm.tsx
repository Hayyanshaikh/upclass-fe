"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import dayjs from "dayjs";
import type { Dayjs } from "dayjs";
import { isAxiosError } from "axios";
import { LuPlus, LuTrash2 } from "react-icons/lu";
import MobileExamDateSheetForm from "@/components/mobile/forms/MobileExamDateSheetForm";
import type { ExamDateSheetValues } from "@/components/mobile/forms/MobileExamDateSheetForm";
import IconButton from "@/components/mobile/ui/MobileIconButton";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import Button from "@/components/ui/Button";
import DatePicker from "@/components/ui/DatePicker";
import Input from "@/components/ui/Input";
import MultiSelect from "@/components/ui/MultiSelect";
import Select from "@/components/ui/Select";
import Switch from "@/components/ui/Switch";
import { examTypeOptions } from "@/constants/exams";
import { examFormDefaults, examGradingOptions } from "@/constants/exam-form";
import { useAcademicTermDropdown } from "@/hooks/useAcademicTermDropdown";
import { useAcademicYearDropdown } from "@/hooks/useAcademicYearDropdown";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useSubjectDropdown } from "@/hooks/useSubjectDropdown";
import {
  useExamsControllerCreate,
  useExamsControllerUpdate,
} from "@/app/api/endpoints";
import type { CreateExamDto, ExamDto, UpdateExamDto } from "@/app/api/schemas";

type ExamFormValues = {
  name: string;
  type?: CreateExamDto["type"];
  term?: string;
  academicYear?: string;
  classes?: string[];
  startDate?: Dayjs;
  endDate?: Dayjs;
  passingPercentage?: number;
  gradingScale?: CreateExamDto["gradingScale"];
  showRank?: boolean;
  notifyParents?: boolean;
};

type MobileExamFormProps = {
  open: boolean;
  exam?: ExamDto;
  onClose: () => void;
  onSaved: (message: string) => void | Promise<void>;
  onDelete?: () => void;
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

function buildInitialValues(exam?: ExamDto): ExamFormValues {
  if (!exam) {
    return {
      name: "",
      classes: [],
      startDate: dayjs(),
      endDate: dayjs(),
      passingPercentage: examFormDefaults.passingPercentage,
      gradingScale: "letter",
      showRank: true,
      notifyParents: true,
    };
  }

  return {
    name: exam.name,
    type: exam.type,
    term: exam.term ?? undefined,
    academicYear: exam.academicYear ?? undefined,
    classes: exam.classIds,
    startDate: dayjs(exam.startDate),
    endDate: dayjs(exam.endDate),
    passingPercentage: exam.passingPercentage,
    gradingScale: exam.gradingScale,
    showRank: exam.showRank,
    notifyParents: exam.notifyParents,
  };
}

type MobileExamFormContentProps = Omit<MobileExamFormProps, "open">;

function MobileExamFormContent({
  exam,
  onClose,
  onSaved,
  onDelete,
}: MobileExamFormContentProps) {
  const [form] = Form.useForm<ExamFormValues>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [dateSheet, setDateSheet] = useState<ExamDateSheetValues[]>(() =>
    (exam?.dateSheet ?? []).map((entry) => ({
      subjectId: entry.subjectId ?? "",
      date: dayjs(entry.date),
      startTime: dayjs(`2000-01-01T${entry.startTime}`),
      totalMarks: entry.totalMarks,
      passingMarks: entry.passingMarks,
    })),
  );
  const [dateSheetFormOpen, setDateSheetFormOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const { options: classOptions, isLoading: classesLoading } =
    useClassDropdown();
  const { options: subjectOptions } = useSubjectDropdown();
  const { options: termOptions, isLoading: termsLoading } =
    useAcademicTermDropdown();
  const {
    options: yearOptions,
    selectedValue: activeYearId,
    isLoading: yearsLoading,
  } = useAcademicYearDropdown(form);
  const { mutateAsync: createExam, isPending: isCreating } =
    useExamsControllerCreate();
  const { mutateAsync: updateExam, isPending: isUpdating } =
    useExamsControllerUpdate();
  const isPending = isCreating || isUpdating;

  const initialValues = buildInitialValues(exam);
  const startDate = Form.useWatch("startDate", form);
  const endDate = Form.useWatch("endDate", form);
  const showRank =
    Form.useWatch("showRank", form) ?? initialValues.showRank ?? true;
  const notifyParents =
    Form.useWatch("notifyParents", form) ??
    initialValues.notifyParents ??
    true;

  const termSelectOptions = termOptions.map((option) => ({
    label: option.label,
    value: option.label,
  }));
  const yearSelectOptions = yearOptions.map((option) => ({
    label: option.label,
    value: option.label,
  }));
  const subjectNames = Object.fromEntries(
    subjectOptions.map((option) => [option.value, option.label]),
  );

  useEffect(() => {
    if (exam || !activeYearId) return;
    if (form.getFieldValue("academicYear")) return;
    const activeYear = yearOptions.find(
      (option) => option.value === activeYearId,
    );
    if (activeYear) form.setFieldsValue({ academicYear: activeYear.label });
  }, [exam, activeYearId, yearOptions, form]);

  function openAddDateSheet() {
    setEditingIndex(null);
    setDateSheetFormOpen(true);
  }

  function openEditDateSheet(index: number) {
    setEditingIndex(index);
    setDateSheetFormOpen(true);
  }

  function handleDateSheetSave(values: ExamDateSheetValues) {
    setDateSheet((previous) =>
      editingIndex === null
        ? [...previous, values]
        : previous.map((row, index) =>
            index === editingIndex ? values : row,
          ),
    );
    setDateSheetFormOpen(false);
    setEditingIndex(null);
  }

  function removeDateSheet(index: number) {
    setDateSheet((previous) =>
      previous.filter((_, rowIndex) => rowIndex !== index),
    );
  }

  async function handleSubmit(values: ExamFormValues) {
    if (isPending) return;

    if (dateSheet.length === 0) {
      setSubmitError("Add at least one subject to the date sheet.");
      return;
    }

    setSubmitError(null);

    const payload: CreateExamDto = {
      name: values.name.trim(),
      type: values.type ?? "Mid-term",
      term: values.term?.trim() || undefined,
      academicYear: values.academicYear?.trim() || undefined,
      startDate: dayjs(values.startDate).format("YYYY-MM-DD"),
      endDate: dayjs(values.endDate).format("YYYY-MM-DD"),
      classIds: values.classes ?? [],
      dateSheet: dateSheet.map((entry) => ({
        subjectId: entry.subjectId,
        date: entry.date.format("YYYY-MM-DD"),
        startTime: entry.startTime.format("HH:mm"),
        totalMarks: Number(entry.totalMarks),
        passingMarks: Number(entry.passingMarks),
      })),
      passingPercentage: Number(
        values.passingPercentage ?? examFormDefaults.passingPercentage,
      ),
      gradingScale: values.gradingScale ?? "letter",
      showRank: Boolean(values.showRank),
      notifyParents: Boolean(values.notifyParents),
    };

    try {
      if (exam) {
        const data: UpdateExamDto = payload;
        await updateExam({ id: exam.id, data });
        await onSaved("Exam updated successfully.");
        return;
      }

      await createExam({ data: payload });
      await onSaved("Exam added successfully.");
    } catch (error) {
      setSubmitError(
        getErrorMessage(error, `Unable to ${exam ? "update" : "add"} exam.`),
      );
    }
  }

  return (
    <>
      <Form
        form={form}
        layout="vertical"
        initialValues={initialValues}
        onFinish={(values) => void handleSubmit(values)}
        onValuesChange={() => setSubmitError(null)}
        scrollToFirstError
        requiredMark={false}
        className="mt-4 flex min-h-0 flex-1 flex-col"
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-1 [&_.ant-form-item]:mb-0">
          <h3 className="text-sm font-semibold text-dark">Exam details</h3>
          <Input
            name="name"
            label="Exam name"
            placeholder="Enter exam name"
            isRequird
            rules={[{ whitespace: true, message: "Enter an exam name." }]}
          />
          <Select
            name="type"
            label="Type"
            options={examTypeOptions}
            placeholder="Select exam type"
            isRequird
          />
          <Select
            name="term"
            label="Term"
            options={termSelectOptions}
            placeholder="Select term"
            loading={termsLoading}
            showSearch={false}
            allowClear
          />
          <Select
            name="academicYear"
            label="Academic year"
            options={yearSelectOptions}
            placeholder="Select academic year"
            loading={yearsLoading}
            showSearch={false}
            allowClear
          />
          <div className="grid grid-cols-2 gap-3">
            <DatePicker name="startDate" label="Start date" isRequird />
            <DatePicker
              name="endDate"
              label="End date"
              isRequird
              minDate={startDate}
            />
          </div>
          <MultiSelect
            name="classes"
            label="Classes"
            options={classOptions}
            placeholder="Select classes"
            loading={classesLoading}
            isRequird
          />

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-dark">Date sheet</h3>
              <Button onClick={openAddDateSheet}>
                <LuPlus size={18} aria-hidden="true" />
                Add subject
              </Button>
            </div>

            {dateSheet.length === 0 ? (
              <p className="rounded-lg border border-border bg-background p-4 text-center text-xs text-gray">
                No subjects added yet.
              </p>
            ) : (
              <ul role="list" className="flex flex-col gap-2">
                {dateSheet.map((entry, index) => {
                  const subjectName =
                    subjectNames[entry.subjectId] ?? "Subject";
                  return (
                    <li
                      key={`${entry.subjectId}-${index}`}
                      className="flex items-start gap-2 rounded-lg border border-border bg-background p-3"
                    >
                      <button
                        type="button"
                        aria-label={`Edit ${subjectName}`}
                        onClick={() => openEditDateSheet(index)}
                        className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <p className="truncate text-sm font-semibold text-dark">
                          {subjectName}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-gray">
                          {entry.date.format("DD MMM YYYY")} ·{" "}
                          {entry.startTime.format("HH:mm")}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-gray">
                          Total {entry.totalMarks} · Passing{" "}
                          {entry.passingMarks}
                        </p>
                      </button>
                      <IconButton
                        variant="danger"
                        label={`Remove ${subjectName}`}
                        onClick={() => removeDateSheet(index)}
                      >
                        <LuTrash2 size={18} aria-hidden="true" />
                      </IconButton>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <h3 className="text-sm font-semibold text-dark">Grading</h3>
          <div className="grid grid-cols-2 gap-3">
            <Input
              name="passingPercentage"
              label="Passing %"
              type="number"
              placeholder="40"
              isRequird
              rules={[
                {
                  pattern: /^\d{1,3}$/,
                  message: "Enter a percentage from 0 to 100.",
                },
              ]}
            />
            <Select
              name="gradingScale"
              label="Grading scale"
              options={examGradingOptions}
              placeholder="Select scale"
              isRequird
              showSearch={false}
            />
          </div>
          <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-dark">
                Show rank on result card
              </p>
              <p className="mt-0.5 text-xs leading-5 text-gray">
                Display the student&apos;s class rank.
              </p>
            </div>
            <Switch
              checked={Boolean(showRank)}
              ariaLabel="Show rank on result card"
              onChange={(checked) => form.setFieldValue("showRank", checked)}
            />
          </div>
          <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-dark">
                Notify parents on publish
              </p>
              <p className="mt-0.5 text-xs leading-5 text-gray">
                Send result notifications when published.
              </p>
            </div>
            <Switch
              checked={Boolean(notifyParents)}
              ariaLabel="Notify parents on publish"
              onChange={(checked) =>
                form.setFieldValue("notifyParents", checked)
              }
            />
          </div>

          {submitError && (
            <p
              role="alert"
              className="rounded-md bg-danger/10 px-3 py-2 text-sm font-semibold text-danger"
            >
              {submitError}
            </p>
          )}
        </div>

        <div className="mt-3 flex shrink-0 items-center gap-2 border-t border-border pt-3">
          {exam && onDelete && (
            <IconButton
              variant="danger"
              label="Delete exam"
              onClick={onDelete}
            >
              <LuTrash2 size={18} aria-hidden="true" />
            </IconButton>
          )}
          <Button
            fullWidth
            variant="secondary"
            disabled={isPending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button fullWidth type="submit" loading={isPending}>
            Save
          </Button>
        </div>
      </Form>

      <MobileExamDateSheetForm
        open={dateSheetFormOpen}
        initialValues={
          editingIndex !== null ? dateSheet[editingIndex] : undefined
        }
        minDate={startDate}
        maxDate={endDate}
        onClose={() => {
          setDateSheetFormOpen(false);
          setEditingIndex(null);
        }}
        onSave={handleDateSheetSave}
      />
    </>
  );
}

export default function MobileExamForm({
  open,
  exam,
  onClose,
  onSaved,
  onDelete,
}: MobileExamFormProps) {
  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title={exam ? "Edit exam" : "Add exam"}
      closeLabel="Close exam form"
    >
      {open && (
        <MobileExamFormContent
          key={exam?.id ?? "new"}
          exam={exam}
          onClose={onClose}
          onSaved={onSaved}
          onDelete={onDelete}
        />
      )}
    </MobileSheet>
  );
}
