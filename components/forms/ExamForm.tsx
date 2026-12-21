"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import dayjs from "dayjs";
import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";
import { LuTrash2 } from "react-icons/lu";
import SectionCard from "@/components/ui/SectionCard";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import MultiSelect from "@/components/ui/MultiSelect";
import DatePicker from "@/components/ui/DatePicker";
import TimePicker from "@/components/ui/TimePicker";
import Button from "@/components/ui/Button";
import ErrorDialog from "@/components/shared/ErrorDialog";
import SuccessDialog from "@/components/shared/SuccessDialog";
import { examTypeOptions } from "@/constants/exams";
import {
  examDateSheetDefaults,
  examFormDefaults,
  examGradingOptions,
  examYesNoOptions,
} from "@/constants/exam-form";
import { useAcademicTermDropdown } from "@/hooks/useAcademicTermDropdown";
import { useAcademicYearDropdown } from "@/hooks/useAcademicYearDropdown";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useSubjectDropdown } from "@/hooks/useSubjectDropdown";
import {
  useExamsControllerCreate,
  useExamsControllerUpdate,
} from "@/app/api/endpoints";
import type { CreateExamDto, UpdateExamDto } from "@/app/api/schemas";
import type { ExamFormProps, ExamFormValues } from "@/types/exam";

export default function ExamForm({ exam, onSaved }: ExamFormProps) {
  const router = useRouter();
  const [form] = Form.useForm<ExamFormValues>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [successRedirect, setSuccessRedirect] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const { options: classOptions, isLoading: classesLoading } =
    useClassDropdown();
  const { options: subjectOptions, isLoading: subjectsLoading } =
    useSubjectDropdown();
  const { options: termOptions, isLoading: termsLoading } =
    useAcademicTermDropdown();
  const {
    options: yearOptions,
    selectedValue: activeYearId,
    isLoading: yearsLoading,
  } = useAcademicYearDropdown(form);
  const { mutateAsync: createExam } = useExamsControllerCreate();
  const { mutateAsync: updateExam } = useExamsControllerUpdate();

  const startDate = Form.useWatch("startDate", form);
  const endDate = Form.useWatch("endDate", form);
  const termSelectOptions = termOptions.map((option) => ({
    label: option.label,
    value: option.label,
  }));
  const yearSelectOptions = yearOptions.map((option) => ({
    label: option.label,
    value: option.label,
  }));

  useEffect(() => {
    if (exam || !activeYearId) return;
    if (form.getFieldValue("academicYear")) return;
    const activeYear = yearOptions.find((option) => option.value === activeYearId);
    if (activeYear) form.setFieldsValue({ academicYear: activeYear.label });
  }, [exam, activeYearId, yearOptions, form]);

  const initialValues: Partial<ExamFormValues> | typeof examFormDefaults = exam
    ? {
        name: exam.name,
        type: exam.type,
        term: exam.term ?? undefined,
        academicYear: exam.academicYear ?? undefined,
        classes: exam.classIds,
        startDate: dayjs(exam.startDate),
        endDate: dayjs(exam.endDate),
        dateSheet: exam.dateSheet.map((entry) => ({
          subjectId: entry.subjectId ?? undefined,
          date: dayjs(entry.date),
          startTime: dayjs(`2000-01-01T${entry.startTime}`),
          totalMarks: entry.totalMarks,
          passingMarks: entry.passingMarks,
        })) as unknown as ExamFormValues["dateSheet"],
        passingPercentage: exam.passingPercentage,
        gradingScale: exam.gradingScale,
        showRank: exam.showRank ? "yes" : "no",
        notifyParents: exam.notifyParents ? "yes" : "no",
      }
    : examFormDefaults;

  async function handleSubmit(values: ExamFormValues) {
    if (isSaving) return;

    setSubmitError(null);
    setSubmitSuccess(null);

    const baseData: CreateExamDto = {
      name: values.name.trim(),
      type: values.type,
      term: values.term?.trim() || undefined,
      academicYear: values.academicYear?.trim() || undefined,
      startDate: dayjs(values.startDate).format("YYYY-MM-DD"),
      endDate: dayjs(values.endDate).format("YYYY-MM-DD"),
      classIds: values.classes ?? [],
      dateSheet: (values.dateSheet ?? []).map((entry) => ({
        subjectId: entry.subjectId,
        date: dayjs(entry.date).format("YYYY-MM-DD"),
        startTime: dayjs(entry.startTime).format("HH:mm"),
        totalMarks: Number(entry.totalMarks),
        passingMarks: Number(entry.passingMarks),
      })),
      passingPercentage: Number(values.passingPercentage),
      gradingScale: values.gradingScale,
      showRank: values.showRank === "yes",
      notifyParents: values.notifyParents === "yes",
    };

    setIsSaving(true);
    try {
      if (exam) {
        const data: UpdateExamDto = baseData;
        await updateExam({ id: exam.id, data });
        await onSaved?.();
        setSubmitSuccess("Exam updated successfully.");
      } else {
        await createExam({ data: baseData });
        setSuccessRedirect("/exams");
        setSubmitSuccess("Exam added successfully.");
      }
    } catch (error) {
      const body = isAxiosError(error)
        ? (error.response?.data as
            | { message?: string; data?: { errors?: string[] } }
            | undefined)
        : undefined;
      const message =
        body?.data?.errors?.[0] ??
        body?.message ??
        (error instanceof Error ? error.message : undefined);
      setSubmitError(
        message ?? `Unable to ${exam ? "update" : "add"} exam.`,
      );
    } finally {
      setIsSaving(false);
    }
  }

  function closeSuccessDialog() {
    setSubmitSuccess(null);
    if (successRedirect) {
      router.push(successRedirect);
      setSuccessRedirect(null);
    }
  }

  return (
    <>
      <ErrorDialog
        open={submitError !== null}
        message={submitError ?? ""}
        onClose={() => setSubmitError(null)}
      />
      <SuccessDialog
        open={submitSuccess !== null}
        message={submitSuccess ?? ""}
        onClose={closeSuccessDialog}
      />
      <Form
        key={exam?.id ?? "create"}
        form={form}
        layout="vertical"
        initialValues={initialValues}
        onFinish={(values) => void handleSubmit(values)}
        onValuesChange={() => {
          setSubmitError(null);
          setSubmitSuccess(null);
        }}
        scrollToFirstError
        requiredMark={false}
        className="flex flex-col gap-5"
      >
        <SectionCard title="Exam details" className="h-auto!">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
            />
            <Select
              name="academicYear"
              label="Academic year"
              options={yearSelectOptions}
              placeholder="Select academic year"
              loading={yearsLoading}
              showSearch={false}
            />
            <DatePicker
              name="startDate"
              label="Start date"
              isRequird
            />
            <DatePicker
              name="endDate"
              label="End date"
              isRequird
              minDate={startDate}
            />
            <MultiSelect
              name="classes"
              label="Classes"
              options={classOptions}
              placeholder="Select classes"
              loading={classesLoading}
              isRequird
            />
          </div>
        </SectionCard>

        <SectionCard title="Date sheet" className="h-auto!">
          <Form.List name="dateSheet">
            {(fields, { add, remove }) => (
              <div className="space-y-4">
                {fields.map((field, index) => (
                  <fieldset key={field.key} className="flex items-end gap-3">
                    <legend className="sr-only">Subject row {index + 1}</legend>
                    <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                      <Select
                        name={[field.name, "subjectId"]}
                        label="Subject"
                        options={subjectOptions}
                        placeholder="Select subject"
                        loading={subjectsLoading}
                        isRequird
                      />
                      <DatePicker
                        name={[field.name, "date"]}
                        label="Date"
                        isRequird
                        minDate={startDate}
                        maxDate={endDate}
                        rules={[
                          {
                            validator: (_, value) => {
                              if (!value || !startDate || !endDate) {
                                return Promise.resolve();
                              }
                              const day = dayjs(value).startOf("day");
                              if (
                                day.isBefore(dayjs(startDate).startOf("day")) ||
                                day.isAfter(dayjs(endDate).startOf("day"))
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
                      <TimePicker
                        name={[field.name, "startTime"]}
                        label="Start time"
                        isRequird
                      />
                      <Input
                        name={[field.name, "totalMarks"]}
                        label="Total marks"
                        type="number"
                        placeholder="100"
                        isRequird
                        rules={[
                          {
                            pattern: /^\d+$/,
                            message: "Enter a whole number.",
                          },
                        ]}
                      />
                      <Input
                        name={[field.name, "passingMarks"]}
                        label="Passing marks"
                        type="number"
                        placeholder="40"
                        isRequird
                        rules={[
                          {
                            pattern: /^\d+$/,
                            message: "Enter a whole number.",
                          },
                        ]}
                      />
                    </div>
                    <Button
                      variant="text"
                      danger
                      className="shrink-0"
                      onClick={() => remove(field.name)}
                    >
                      <LuTrash2 aria-hidden="true" />
                      <span className="sr-only">
                        Remove subject row {index + 1}
                      </span>
                    </Button>
                  </fieldset>
                ))}
                <Button
                  variant="secondary"
                  onClick={() => add({ ...examDateSheetDefaults })}
                >
                  Add subject
                </Button>
              </div>
            )}
          </Form.List>
        </SectionCard>

        <SectionCard title="Grading" className="h-auto!">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Input
              name="passingPercentage"
              label="Passing percentage (%)"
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
              placeholder="Select grading scale"
              isRequird
              showSearch={false}
            />
            <Select
              name="showRank"
              label="Show rank on result card"
              options={examYesNoOptions}
              showSearch={false}
            />
            <Select
              name="notifyParents"
              label="Notify parents on publish"
              options={examYesNoOptions}
              showSearch={false}
            />
          </div>
        </SectionCard>

        <div className="flex flex-wrap justify-end gap-3 pb-4">
          <Button variant="secondary" onClick={() => router.push("/exams")}>
            Cancel
          </Button>
          <Button loading={isSaving} onClick={() => form.submit()}>
            {exam ? "Update exam" : "Save exam"}
          </Button>
        </div>
      </Form>
    </>
  );
}
