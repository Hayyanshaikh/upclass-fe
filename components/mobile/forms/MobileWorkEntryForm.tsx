"use client";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Form } from "antd";
import dayjs from "dayjs";
import {
  LuChevronLeft,
  LuChevronRight,
  LuCircleAlert,
  LuCircleCheck,
  LuPaperclip,
  LuPlus,
  LuTrash2,
  LuUpload,
} from "react-icons/lu";
import Button from "@/components/ui/Button";
import DateSlider from "@/components/ui/DateSlider";
import FileUpload from "@/components/ui/FileUpload";
import Input from "@/components/ui/Input";
import Loader from "@/components/ui/Loader";
import Select from "@/components/ui/Select";
import StatusBadge from "@/components/ui/StatusBadge";
import TextArea from "@/components/ui/TextArea";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import IconButton from "@/components/mobile/ui/MobileIconButton";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useWorkSubjectOptions } from "@/hooks/useWorkSubjectOptions";
import { useWorkingDays } from "@/hooks/useWorkingDays";
import { handleImageUpload } from "@/utils/handle-image-upload";
import {
  useWorkManagementControllerCreate,
  useWorkManagementControllerFindOne,
  useWorkManagementControllerUpdate,
} from "@/app/api/endpoints";
import type { CreateWorkEntryDto, WorkEntryDto } from "@/app/api/schemas";
import {
  GENERAL_SUBJECT_KEY,
  getWorkEntryErrorMessage,
  getWorkSubjectRowKey,
  getWorkTabByType,
  getWorkTypeFromParam,
  isWorkingDayValue,
  isWorkSubjectRowComplete,
  nextWorkingDate,
  toDateOnly,
  workEntryTypeLabels,
  type WorkEntryFormValues,
  type WorkEntryStatusValue,
  type WorkEntrySubjectFormValues,
  type WorkEntryTypeValue,
  type WorkSubjectDetails,
} from "@/lib/api/work-management";

type WorkEntryAttachment = {
  id: string;
  name: string;
  url: string;
};

type SubjectListRow = {
  key: string;
  name: string;
  code: string;
  isGeneral?: boolean;
};

type Feedback = {
  tone: "success" | "error";
  message: string;
  navigateOnClose?: boolean;
};

function buildInitialValues(entry?: WorkEntryDto): WorkEntryFormValues {
  const details: Record<string, WorkEntrySubjectFormValues> = {};
  for (const subject of entry?.subjects ?? []) {
    details[getWorkSubjectRowKey(subject.subjectId)] = {
      title: subject.title ?? "",
      chapter: subject.chapter ?? "",
      description: subject.description ?? "",
      bookPage: subject.bookPage ?? "",
      exercise: subject.exercise ?? "",
    };
  }
  return {
    date: entry ? toDateOnly(entry.date) : dayjs().format("YYYY-MM-DD"),
    classSectionId: entry?.classSectionId,
    subjectIds: (entry?.subjects ?? [])
      .map((subject) => subject.subjectId)
      .filter((subjectId): subjectId is string => Boolean(subjectId)),
    details,
  };
}

function buildInitialAttachments(
  entry?: WorkEntryDto,
): Record<string, WorkEntryAttachment[]> {
  const map: Record<string, WorkEntryAttachment[]> = {};
  for (const subject of entry?.subjects ?? []) {
    map[getWorkSubjectRowKey(subject.subjectId)] = (
      subject.attachments ?? []
    ).map(({ id, name, url }) => ({ id, name, url }));
  }
  return map;
}

function buildSubjectCatalog(
  subjects: WorkSubjectDetails[],
  entry?: WorkEntryDto,
) {
  const catalog = subjects.map(({ id, name, code }) => ({ id, name, code }));
  for (const subject of entry?.subjects ?? []) {
    if (
      subject.subjectId &&
      !catalog.some((item) => item.id === subject.subjectId)
    ) {
      catalog.push({
        id: subject.subjectId,
        name: subject.subjectName ?? "Subject",
        code: subject.subjectCode ?? "",
      });
    }
  }
  return catalog;
}

function getFirstErrorField(validationError: unknown) {
  return (validationError as { errorFields?: { name: (string | number)[] }[] })
    .errorFields?.[0];
}

type MobileWorkEntryFormContentProps = {
  type: WorkEntryTypeValue;
  entry?: WorkEntryDto;
  onRefetch: () => Promise<unknown>;
};

function MobileWorkEntryFormContent({
  type,
  entry,
  onRefetch,
}: MobileWorkEntryFormContentProps) {
  const router = useRouter();
  const [form] = Form.useForm<WorkEntryFormValues>();
  const [initialValues] = useState(() => buildInitialValues(entry));
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>(
    () => initialValues.subjectIds ?? [],
  );
  const [existingAttachments, setExistingAttachments] = useState<
    Record<string, WorkEntryAttachment[]>
  >(() => buildInitialAttachments(entry));
  const [detailKey, setDetailKey] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [selectionBeforeOpen, setSelectionBeforeOpen] = useState<{
    wasSelected: boolean;
    ids: string[];
  } | null>(null);
  const [subjectError, setSubjectError] = useState<string | null>(null);
  const [pendingStatus, setPendingStatus] =
    useState<WorkEntryStatusValue | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const { options: classSectionOptions, isLoading: classSectionsLoading } =
    useClassDropdown(true);
  const { subjects, isLoading: subjectsLoading } = useWorkSubjectOptions();
  const { days: workingDays, isLoading: workingDaysLoading } = useWorkingDays();
  const { mutateAsync: createEntry, isPending: isCreating } =
    useWorkManagementControllerCreate();
  const { mutateAsync: updateEntry, isPending: isUpdating } =
    useWorkManagementControllerUpdate();
  const isBusy = isCreating || isUpdating || isUploading;

  // Default useWatch reads only registered fields, so when the sheet mounts one
  // subject's fields the other subjects' details disappear from the snapshot.
  const watchedDetails = Form.useWatch("details", { form, preserve: true });
  const details = {
    ...(initialValues.details ?? {}),
    ...(watchedDetails ?? {}),
  };

  const tab = getWorkTabByType(type);
  const typeLabel = workEntryTypeLabels[type];
  const allowGeneral = type === "DAILY_DIARY";
  const workingDayKeys = workingDays.map((day) => day.key);
  const workingDaySignature = workingDayKeys.join(",");
  const listHref = `/work-management?tab=${tab.key}`;
  const title = entry
    ? `Edit ${typeLabel.toLowerCase()}`
    : `Add ${typeLabel.toLowerCase()}`;

  const catalog = buildSubjectCatalog(subjects, entry);
  const allRows: SubjectListRow[] = [
    ...(allowGeneral
      ? [
          {
            key: GENERAL_SUBJECT_KEY,
            name: "General",
            code: "",
            isGeneral: true,
          },
        ]
      : []),
    ...catalog.map((subject) => ({
      key: subject.id,
      name: subject.name,
      code: subject.code,
    })),
  ];
  const selectedRows: SubjectListRow[] =
    allowGeneral && selectedSubjectIds.length === 0
      ? [
          {
            key: GENERAL_SUBJECT_KEY,
            name: "General",
            code: "",
            isGeneral: true,
          },
        ]
      : selectedSubjectIds
          .map((subjectId) => allRows.find((row) => row.key === subjectId))
          .filter((row): row is SubjectListRow => Boolean(row));
  const activeRow = selectedRows.find((row) => row.key === detailKey) ?? null;
  const completedCount = selectedRows.filter((row) =>
    isWorkSubjectRowComplete(details[row.key]),
  ).length;

  function isRowSelected(row: SubjectListRow) {
    return row.isGeneral
      ? allowGeneral && selectedSubjectIds.length === 0
      : selectedSubjectIds.includes(row.key);
  }

  function selectRow(row: SubjectListRow) {
    setSubjectError(null);
    if (row.isGeneral) {
      setSelectedSubjectIds([]);
      return;
    }
    if (!selectedSubjectIds.includes(row.key)) {
      setSelectedSubjectIds([...selectedSubjectIds, row.key]);
    }
  }

  function toggleRow(row: SubjectListRow) {
    setSubjectError(null);
    if (row.isGeneral) {
      setSelectedSubjectIds([]);
      return;
    }
    setSelectedSubjectIds(
      selectedSubjectIds.includes(row.key)
        ? selectedSubjectIds.filter((id) => id !== row.key)
        : [...selectedSubjectIds, row.key],
    );
  }

  function openRow(row: SubjectListRow) {
    setSelectionBeforeOpen({
      wasSelected: isRowSelected(row),
      ids: selectedSubjectIds,
    });
    selectRow(row);
    setDetailKey(row.key);
    setSheetOpen(true);
  }

  function closeRowSheet() {
    if (selectionBeforeOpen && !selectionBeforeOpen.wasSelected && activeRow) {
      if (activeRow.isGeneral) {
        setSelectedSubjectIds(selectionBeforeOpen.ids);
      } else {
        const detail = form.getFieldValue(["details", activeRow.key]) as
          | WorkEntrySubjectFormValues
          | undefined;
        if (!isWorkSubjectRowComplete(detail)) {
          setSelectedSubjectIds((previous) =>
            previous.filter((id) => id !== activeRow.key),
          );
        }
      }
    }
    setSelectionBeforeOpen(null);
    setSheetOpen(false);
  }

  function unselectActiveRow() {
    if (!activeRow) return;
    setSelectedSubjectIds((previous) =>
      previous.filter((id) => id !== activeRow.key),
    );
    setSelectionBeforeOpen(null);
    setSheetOpen(false);
  }

  useEffect(() => {
    if (entry || workingDaysLoading) return;
    const current = form.getFieldValue("date") as string | undefined;
    const keys = workingDaySignature ? workingDaySignature.split(",") : [];
    if (!current || !isWorkingDayValue(current, keys)) {
      form.setFieldValue("date", nextWorkingDate(current ?? dayjs(), keys));
    }
  }, [entry, workingDaysLoading, workingDaySignature, form]);

  function removeAttachment(key: string, id: string) {
    setExistingAttachments((previous) => ({
      ...previous,
      [key]: (previous[key] ?? []).filter((attachment) => attachment.id !== id),
    }));
  }

  async function saveActiveDetail() {
    if (!activeRow) return;
    const names: (string | number)[][] = [
      ["details", activeRow.key, "title"],
      ["details", activeRow.key, "chapter"],
      ["details", activeRow.key, "description"],
      ["details", activeRow.key, "bookPage"],
      ["details", activeRow.key, "exercise"],
    ];
    try {
      await form.validateFields(names);
    } catch (validationError) {
      const firstError = getFirstErrorField(validationError);
      if (firstError) {
        form.scrollToField(firstError.name, {
          behavior: "smooth",
          block: "center",
        });
      }
      return;
    }
    setSheetOpen(false);
  }

  async function submitWithStatus(status: WorkEntryStatusValue) {
    if (isBusy) return;
    const isPublish = status === "PUBLISHED";

    let values: WorkEntryFormValues;
    try {
      values = await form.validateFields(["date", "classSectionId"]);
    } catch (validationError) {
      const firstError = getFirstErrorField(validationError);
      if (firstError) {
        form.scrollToField(firstError.name, {
          behavior: "smooth",
          block: "center",
        });
      }
      return;
    }

    const detailsValues = (form.getFieldValue("details") ?? {}) as Record<
      string,
      WorkEntrySubjectFormValues
    >;

    if (!allowGeneral && selectedRows.length === 0) {
      setSubjectError("Select at least one subject.");
      return;
    }

    if (isPublish) {
      const incomplete = selectedRows.filter(
        (row) => !isWorkSubjectRowComplete(detailsValues[row.key]),
      );
      if (incomplete.length) {
        setFeedback({
          tone: "error",
          message: `Add a title and description for: ${incomplete
            .map((row) => row.name)
            .join(", ")}.`,
        });
        return;
      }
    }

    setPendingStatus(status);
    setFeedback(null);

    const pendingFiles: { key: string; file: File }[] = [];
    for (const row of selectedRows) {
      const file = detailsValues[row.key]?.attachment?.[0]?.originFileObj;
      if (file) pendingFiles.push({ key: row.key, file });
    }

    const uploadedByKey: Record<string, { name: string; url: string }> = {};
    if (pendingFiles.length) {
      setIsUploading(true);
      try {
        for (const { key, file } of pendingFiles) {
          const uploaded = await handleImageUpload(file);
          if (!uploaded.url) {
            throw new Error("Upload did not return a file URL.");
          }
          uploadedByKey[key] = { name: file.name, url: uploaded.url };
        }
      } catch (uploadError) {
        setIsUploading(false);
        setPendingStatus(null);
        setFeedback({
          tone: "error",
          message: getWorkEntryErrorMessage(
            uploadError,
            "Unable to upload the attachment.",
          ),
        });
        return;
      }
      setIsUploading(false);
    }

    const subjectPayload: CreateWorkEntryDto["subjects"] = selectedRows.map(
      (row) => {
        const detail = detailsValues[row.key] ?? {};
        const existing = (existingAttachments[row.key] ?? []).map(
          ({ name, url }) => ({ name, url }),
        );
        const uploaded = uploadedByKey[row.key];
        return {
          subjectId: row.key === GENERAL_SUBJECT_KEY ? null : row.key,
          title: detail.title?.trim() ?? "",
          chapter: detail.chapter?.trim() || undefined,
          description: detail.description?.trim() ?? "",
          bookPage: detail.bookPage?.trim() || undefined,
          exercise: detail.exercise?.trim() || undefined,
          attachments: [...existing, ...(uploaded ? [uploaded] : [])],
        };
      },
    );

    const classId =
      classSectionOptions.find(
        (option) => option.value === values.classSectionId,
      )?.classId ??
      entry?.classId ??
      "";
    const payload: CreateWorkEntryDto = {
      type,
      status: status as CreateWorkEntryDto["status"],
      classId,
      classSectionId: values.classSectionId ?? "",
      date: values.date ?? "",
      subjects: subjectPayload,
    };

    const fallbackMessage = `${typeLabel} ${
      status === "PUBLISHED" ? "published" : "draft saved"
    } successfully.`;

    try {
      if (entry) {
        const result = await updateEntry({ id: entry.id, data: payload });
        await onRefetch();
        setFeedback({
          tone: "success",
          message: result?.message ?? fallbackMessage,
          navigateOnClose: true,
        });
      } else {
        const result = await createEntry({ data: payload });
        setFeedback({
          tone: "success",
          message: result?.message ?? fallbackMessage,
          navigateOnClose: true,
        });
      }
    } catch (submitError) {
      setFeedback({
        tone: "error",
        message: getWorkEntryErrorMessage(
          submitError,
          `Unable to save ${typeLabel.toLowerCase()}.`,
        ),
      });
    } finally {
      setPendingStatus(null);
    }
  }

  function handleFeedbackClose() {
    const shouldNavigate = Boolean(
      feedback?.tone === "success" && feedback.navigateOnClose,
    );
    setFeedback(null);
    if (shouldNavigate) router.push(listHref);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <IconButton
          variant="ghost"
          href={listHref}
          label="Back to work management"
        >
          <LuChevronLeft size={22} aria-hidden="true" />
        </IconButton>
        <h1 className="text-lg font-bold text-dark">{title}</h1>
      </div>

      <Form
        form={form}
        layout="vertical"
        initialValues={initialValues}
        scrollToFirstError
        requiredMark={false}
        className="flex flex-col gap-4 [&_.ant-form-item]:mb-0"
      >
        <Form.Item
          name="date"
          layout="vertical"
          rules={[
            { required: true, message: "Select a date." },
            {
              validator: (_, value?: string) => {
                if (!value || workingDaysLoading) return Promise.resolve();
                return isWorkingDayValue(value, workingDayKeys)
                  ? Promise.resolve()
                  : Promise.reject(new Error("Select a school working day."));
              },
            },
          ]}
        >
          <DateSlider
            ariaLabel="Entry date"
            workingDays={workingDayKeys.length ? workingDayKeys : undefined}
          />
        </Form.Item>

        <Select
          name="classSectionId"
          label="Class"
          placeholder="Select class"
          options={classSectionOptions}
          loading={classSectionsLoading}
          showSearch
          isRequird
        />

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-dark">Subjects</p>
            <span className="text-xs text-gray">
              {selectedRows.length > 0
                ? `${completedCount}/${selectedRows.length} complete`
                : "Select one or more"}
            </span>
          </div>
          {subjectError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {subjectError}
            </p>
          )}
          {subjectsLoading ? (
            <div
              className="flex flex-col gap-2 rounded-lg border border-border p-2"
              aria-hidden="true"
            >
              {[0, 1, 2].map((item) => (
                <span
                  key={item}
                  className="h-12 animate-pulse rounded-md bg-foreground"
                />
              ))}
            </div>
          ) : allRows.length === 0 ? (
            <p className="rounded-md border border-dashed border-border px-3 py-2 text-xs text-gray">
              No subjects found. Add subjects first to attach one.
            </p>
          ) : (
            <>
              <ul
                role="list"
                className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border bg-background"
              >
                {allRows.map((row) => {
                  const selected = isRowSelected(row);
                  const complete = isWorkSubjectRowComplete(details[row.key]);
                  const titlePreview = details[row.key]?.title?.trim();
                  const attachmentCount =
                    (existingAttachments[row.key]?.length ?? 0) +
                    (details[row.key]?.attachment?.length ?? 0);
                  return (
                    <li
                      key={row.key}
                      className={`flex items-center ${
                        selected ? "bg-background" : "bg-foreground/30"
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={selected}
                        aria-label={
                          row.isGeneral
                            ? "Use General diary entry"
                            : selected
                              ? `Remove ${row.name}`
                              : `Select ${row.name}`
                        }
                        onClick={() => toggleRow(row)}
                        className="flex shrink-0 cursor-pointer items-center py-2.5 pl-3 pr-1.5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                      >
                        <span
                          aria-hidden="true"
                          className={`flex size-7 shrink-0 items-center justify-center rounded-full ${
                            selected
                              ? complete
                                ? "bg-primary/10 text-primary"
                                : "bg-warning/10 text-warning"
                              : "border border-dashed border-border bg-background text-gray"
                          }`}
                        >
                          {selected ? (
                            complete ? (
                              <LuCircleCheck size={18} />
                            ) : (
                              <LuCircleAlert size={18} />
                            )
                          ) : (
                            <LuPlus size={14} />
                          )}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openRow(row)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-2.5 pl-1.5 pr-3 text-left active:bg-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span
                              className={`truncate text-sm font-semibold ${
                                selected ? "text-dark" : "text-gray"
                              }`}
                            >
                              {row.name}
                            </span>
                            {row.code && (
                              <span className="shrink-0 text-[11px] font-medium text-gray">
                                {row.code}
                              </span>
                            )}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-gray">
                            {selected
                              ? complete
                                ? titlePreview || "Details complete"
                                : "Tap to add title & description"
                              : row.isGeneral
                                ? "General diary entry"
                                : "Tap to add details"}
                          </span>
                        </span>
                        {selected && attachmentCount > 0 && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-gray">
                            <LuPaperclip size={12} aria-hidden="true" />
                            {attachmentCount}
                          </span>
                        )}
                        <LuChevronRight
                          size={18}
                          className="shrink-0 text-gray"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="text-xs text-gray">
                Tap a subject to fill its title, description and attachments.
                Publish only after every selected subject is complete.
              </p>
            </>
          )}
        </div>

        <div className="sticky -bottom-4 z-10 -mx-4 -mb-4 mt-2 flex items-center gap-2 border-t border-border bg-background px-4 py-3">
          <Button
            fullWidth
            variant="secondary"
            loading={isBusy && pendingStatus === "DRAFT"}
            disabled={isBusy}
            onClick={() => void submitWithStatus("DRAFT")}
          >
            Save draft
          </Button>
          <Button
            fullWidth
            loading={isBusy && pendingStatus === "PUBLISHED"}
            disabled={isBusy}
            onClick={() => void submitWithStatus("PUBLISHED")}
          >
            Publish
          </Button>
        </div>

        <MobileSheet
          open={sheetOpen && activeRow !== null}
          onClose={closeRowSheet}
          title={activeRow ? `${activeRow.name} details` : "Subject details"}
          closeLabel="Close subject details"
        >
          {activeRow && (
            <>
              <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4">
                <div className="flex flex-col gap-4 pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-gray">
                      {activeRow.code
                        ? `${activeRow.name} · ${activeRow.code}`
                        : activeRow.name}
                    </p>
                    <StatusBadge
                      variant={
                        isWorkSubjectRowComplete(details[activeRow.key])
                          ? "success"
                          : "warning"
                      }
                    >
                      {isWorkSubjectRowComplete(details[activeRow.key])
                        ? "Complete"
                        : "Incomplete"}
                    </StatusBadge>
                  </div>

                  <Input
                    name={["details", activeRow.key, "title"]}
                    label="Title"
                    placeholder="e.g. Chapter 3 - Exercise 3.1"
                    isRequird
                    rules={[
                      { whitespace: true, message: "Enter a title." },
                      {
                        max: 200,
                        message: "Title must be 200 characters or fewer.",
                      },
                    ]}
                  />

                  <Input
                    name={["details", activeRow.key, "chapter"]}
                    label="Chapter / Unit"
                    placeholder="e.g. Chapter 3 - Fractions"
                    rules={[
                      {
                        max: 200,
                        message: "Chapter must be 200 characters or fewer.",
                      },
                    ]}
                  />

                  <TextArea
                    name={["details", activeRow.key, "description"]}
                    label="Description"
                    rows={4}
                    placeholder="Write the work details or instructions"
                    rules={[
                      {
                        required: true,
                        whitespace: true,
                        message: "Enter a description.",
                      },
                      {
                        max: 3000,
                        message:
                          "Description must be 3000 characters or fewer.",
                      },
                    ]}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      name={["details", activeRow.key, "bookPage"]}
                      label="Book page"
                      placeholder="e.g. 45-47"
                      rules={[
                        {
                          max: 100,
                          message: "Book page must be 100 characters or fewer.",
                        },
                      ]}
                    />
                    <Input
                      name={["details", activeRow.key, "exercise"]}
                      label="Exercise"
                      placeholder="e.g. Exercise 3.1"
                      rules={[
                        {
                          max: 200,
                          message: "Exercise must be 200 characters or fewer.",
                        },
                      ]}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <p className="text-sm font-semibold text-dark">
                      Attachments
                    </p>
                    {(existingAttachments[activeRow.key]?.length ?? 0) > 0 && (
                      <ul
                        role="list"
                        className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border"
                      >
                        {(existingAttachments[activeRow.key] ?? []).map(
                          (attachment) => (
                            <li
                              key={attachment.id}
                              className="flex items-center gap-2 px-3 py-2 text-sm"
                            >
                              <LuPaperclip
                                size={15}
                                className="shrink-0 text-gray"
                                aria-hidden="true"
                              />
                              <a
                                href={attachment.url}
                                target="_blank"
                                rel="noreferrer"
                                className="min-w-0 flex-1 truncate font-semibold text-dark hover:text-primary hover:underline"
                              >
                                {attachment.name}
                              </a>
                              <IconButton
                                variant="ghost"
                                label={`Remove ${attachment.name}`}
                                onClick={() =>
                                  removeAttachment(activeRow.key, attachment.id)
                                }
                              >
                                <LuTrash2 size={16} aria-hidden="true" />
                              </IconButton>
                            </li>
                          ),
                        )}
                      </ul>
                    )}
                    {(existingAttachments[activeRow.key]?.length ?? 0) < 5 ? (
                      <>
                        <FileUpload
                          name={["details", activeRow.key, "attachment"]}
                          maxSizeMB={5}
                        />
                        <p className="flex items-center gap-1.5 text-xs text-gray">
                          <LuUpload size={12} aria-hidden="true" />
                          PDF or image up to 5 MB. It is uploaded when you save.
                        </p>
                      </>
                    ) : (
                      <p className="rounded-md border border-dashed border-border px-3 py-2 text-xs text-gray">
                        Maximum 5 attachments reached. Remove one to add
                        another.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex shrink-0 items-center gap-2 border-t border-border pt-3">
                {!activeRow.isGeneral && (
                  <IconButton
                    variant="danger"
                    label={`Remove ${activeRow.name}`}
                    onClick={unselectActiveRow}
                  >
                    <LuTrash2 size={18} aria-hidden="true" />
                  </IconButton>
                )}
                <Button fullWidth variant="secondary" onClick={closeRowSheet}>
                  Cancel
                </Button>
                <Button fullWidth onClick={() => void saveActiveDetail()}>
                  Save
                </Button>
              </div>
            </>
          )}
        </MobileSheet>
      </Form>

      <MobileFeedbackDialog
        open={feedback !== null}
        tone={feedback?.tone ?? "success"}
        message={feedback?.message ?? ""}
        onClose={handleFeedbackClose}
      />
    </div>
  );
}

export default function MobileWorkEntryForm() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const entryId = params?.id;
  const { canCreate, canEdit } = useRolePermission("work_management");
  const {
    data: response,
    isLoading,
    error,
    refetch,
  } = useWorkManagementControllerFindOne(entryId ?? "", {
    query: { enabled: Boolean(entryId), refetchOnMount: "always" },
  });

  const entry = entryId ? response?.data : undefined;
  const type = entry?.type ?? getWorkTypeFromParam(searchParams.get("type"));
  const tab = getWorkTabByType(type);
  const typeLabel = workEntryTypeLabels[type];
  const listHref = `/work-management?tab=${tab.key}`;
  const title = entryId
    ? `Edit ${typeLabel.toLowerCase()}`
    : `Add ${typeLabel.toLowerCase()}`;

  if (entryId && isLoading) return <Loader />;

  if (entryId && (error || !entry)) {
    const notFound = isAxiosError(error) && error.response?.status === 404;
    return (
      <div className="flex flex-col gap-4 pb-20">
        <div className="flex items-center gap-2">
          <IconButton
            variant="ghost"
            href={listHref}
            label="Back to work management"
          >
            <LuChevronLeft size={22} aria-hidden="true" />
          </IconButton>
          <h1 className="text-lg font-bold text-dark">{title}</h1>
        </div>
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-md border border-danger bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          <span>
            {notFound ? "Work entry not found." : "Unable to load work entry."}
          </span>
          {!notFound && (
            <Button variant="link" onClick={() => void refetch()}>
              Retry
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (!entryId && !canCreate) {
    return (
      <MobileFormMessage
        listHref={listHref}
        title={title}
        message="You do not have permission to add work entries."
      />
    );
  }

  if (entryId && !canEdit) {
    return (
      <MobileFormMessage
        listHref={listHref}
        title={title}
        message="You do not have permission to edit work entries."
      />
    );
  }

  if (entry && !entry.canManage) {
    return (
      <MobileFormMessage
        listHref={listHref}
        title={title}
        message="You can only change work entries you created."
      />
    );
  }

  return (
    <MobileWorkEntryFormContent
      key={entry?.id ?? `new-${type}`}
      type={type}
      entry={entry}
      onRefetch={refetch}
    />
  );
}

function MobileFormMessage({
  listHref,
  title,
  message,
}: {
  listHref: string;
  title: string;
  message: string;
}) {
  return (
    <div className="flex flex-col gap-4 pb-20">
      <div className="flex items-center gap-2">
        <IconButton
          variant="ghost"
          href={listHref}
          label="Back to work management"
        >
          <LuChevronLeft size={22} aria-hidden="true" />
        </IconButton>
        <h1 className="text-lg font-bold text-dark">{title}</h1>
      </div>
      <p
        role="alert"
        className="rounded-md border border-danger bg-danger/10 px-3 py-2 text-sm text-danger"
      >
        {message}
      </p>
    </div>
  );
}
