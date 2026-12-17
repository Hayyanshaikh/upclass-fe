"use client";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Form } from "antd";
import dayjs from "dayjs";
import {
  LuCheck,
  LuPaperclip,
  LuPlus,
  LuSave,
  LuSend,
  LuTrash2,
  LuUpload,
} from "react-icons/lu";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import DateSlider from "@/components/ui/DateSlider";
import FileUpload from "@/components/ui/FileUpload";
import Input from "@/components/ui/Input";
import Loader from "@/components/ui/Loader";
import SectionCard from "@/components/ui/SectionCard";
import Select from "@/components/ui/Select";
import StatusBadge from "@/components/ui/StatusBadge";
import TextArea from "@/components/ui/TextArea";
import ErrorDialog from "@/components/shared/ErrorDialog";
import DeleteDialog from "@/components/shared/DeleteDialog";
import PageHeader from "@/components/shared/PageHeader";
import SuccessDialog from "@/components/shared/SuccessDialog";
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

function FormPageMessage({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div>
      <PageHeader
        title={title}
        breadcrumbs={[
          { title: "Work Management", href: "/work-management" },
          { title },
        ]}
      />
      <Alert type="error" role="alert" message={message} />
    </div>
  );
}

type WorkEntryFormContentProps = {
  type: WorkEntryTypeValue;
  entry?: WorkEntryDto;
  onRefetch: () => Promise<unknown>;
};

function WorkEntryFormContent({
  type,
  entry,
  onRefetch,
}: WorkEntryFormContentProps) {
  const router = useRouter();
  const [form] = Form.useForm<WorkEntryFormValues>();
  const [initialValues] = useState(() => buildInitialValues(entry));
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>(
    () => initialValues.subjectIds ?? [],
  );
  const [existingAttachments, setExistingAttachments] = useState<
    Record<string, WorkEntryAttachment[]>
  >(() => buildInitialAttachments(entry));
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [removingRow, setRemovingRow] = useState<SubjectListRow | null>(null);
  const [subjectError, setSubjectError] = useState<string | null>(null);
  const [pendingStatus, setPendingStatus] =
    useState<WorkEntryStatusValue | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorTitle, setErrorTitle] = useState("Unable to save work entry");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { options: classSectionOptions, isLoading: classSectionsLoading } =
    useClassDropdown(true);
  const { subjects, isLoading: subjectsLoading } = useWorkSubjectOptions();
  const { days: workingDays, isLoading: workingDaysLoading } = useWorkingDays();
  const { mutateAsync: createEntry, isPending: isCreating } =
    useWorkManagementControllerCreate();
  const { mutateAsync: updateEntry, isPending: isUpdating } =
    useWorkManagementControllerUpdate();
  const isBusy = isCreating || isUpdating || isUploading;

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
  const resolvedActiveKey = selectedRows.some((row) => row.key === activeKey)
    ? activeKey
    : (selectedRows[0]?.key ?? null);

  function isRowSelected(row: SubjectListRow) {
    return row.isGeneral
      ? allowGeneral && selectedSubjectIds.length === 0
      : selectedSubjectIds.includes(row.key);
  }

  function activateRow(row: SubjectListRow) {
    setSubjectError(null);
    if (row.isGeneral) {
      setSelectedSubjectIds([]);
      setActiveKey(row.key);
      return;
    }
    if (!selectedSubjectIds.includes(row.key)) {
      setSelectedSubjectIds([...selectedSubjectIds, row.key]);
    }
    setActiveKey(row.key);
  }

  function confirmRemoveRow() {
    if (!removingRow) return;
    setSubjectError(null);
    const next = selectedSubjectIds.filter((id) => id !== removingRow.key);
    setSelectedSubjectIds(next);
    if (activeKey === removingRow.key) {
      setActiveKey(next[0] ?? (allowGeneral ? GENERAL_SUBJECT_KEY : null));
    }
    setRemovingRow(null);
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

  function goBack() {
    router.push(listHref);
  }

  async function submitWithStatus(status: WorkEntryStatusValue) {
    if (isBusy) return;
    const isPublish = status === "PUBLISHED";

    let values: WorkEntryFormValues;
    try {
      values = isPublish
        ? await form.validateFields()
        : await form.validateFields(["date", "classSectionId"]);
    } catch (validationError) {
      const firstError = (
        validationError as { errorFields?: { name: (string | number)[] }[] }
      ).errorFields?.[0];
      if (firstError) {
        if (
          firstError.name[0] === "details" &&
          typeof firstError.name[1] === "string"
        ) {
          setActiveKey(firstError.name[1]);
        }
        const fieldName = firstError.name;
        window.setTimeout(() => {
          form.scrollToField(fieldName, {
            behavior: "smooth",
            block: "center",
          });
        }, 0);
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
        setActiveKey(incomplete[0].key);
        setErrorTitle("Complete subject details");
        setErrorMessage(
          `Add a title and description for: ${incomplete
            .map((row) => row.name)
            .join(", ")}.`,
        );
        return;
      }
    }

    setPendingStatus(status);
    setErrorTitle("Unable to save work entry");
    setErrorMessage(null);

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
        setErrorMessage(
          getWorkEntryErrorMessage(
            uploadError,
            "Unable to upload the attachment.",
          ),
        );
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
        setSuccessMessage(result?.message ?? fallbackMessage);
      } else {
        const result = await createEntry({ data: payload });
        setSuccessMessage(result?.message ?? fallbackMessage);
      }
    } catch (submitError) {
      setErrorMessage(
        getWorkEntryErrorMessage(
          submitError,
          `Unable to save ${typeLabel.toLowerCase()}.`,
        ),
      );
    } finally {
      setPendingStatus(null);
    }
  }

  return (
    <div>
      <PageHeader
        title={
          entry
            ? `Edit ${typeLabel.toLowerCase()}`
            : `Add ${typeLabel.toLowerCase()}`
        }
        subtitle={tab.description}
        breadcrumbs={[
          { title: "Work Management", href: listHref },
          {
            title: entry
              ? `Edit ${typeLabel.toLowerCase()}`
              : `Add ${typeLabel.toLowerCase()}`,
          },
        ]}
        actions={
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="secondary" disabled={isBusy} onClick={goBack}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              loading={isBusy && pendingStatus === "DRAFT"}
              disabled={isBusy}
              onClick={() => void submitWithStatus("DRAFT")}
            >
              <LuSave size={16} aria-hidden="true" />
              Save draft
            </Button>
            <Button
              loading={isBusy && pendingStatus === "PUBLISHED"}
              disabled={isBusy}
              onClick={() => void submitWithStatus("PUBLISHED")}
            >
              <LuSend size={16} aria-hidden="true" />
              Publish
            </Button>
          </div>
        }
      />

      <Form
        form={form}
        layout="vertical"
        initialValues={initialValues}
        scrollToFirstError
        requiredMark={false}
        className="flex flex-col gap-5 [&_.ant-form-item]:mb-0"
      >
        <SectionCard title="Work details" className="h-auto!">
          <div className="flex flex-col gap-4">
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
                      : Promise.reject(
                          new Error("Select a school working day."),
                        );
                  },
                },
              ]}
            >
              <DateSlider
                ariaLabel="Entry date"
                workingDays={workingDayKeys.length ? workingDayKeys : undefined}
              />
            </Form.Item>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                name="classSectionId"
                label="Class"
                placeholder="Select class"
                options={classSectionOptions}
                loading={classSectionsLoading}
                showSearch
                isRequird
              />
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Subject details" className="h-auto!">
          {subjectsLoading ? (
            <div
              className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]"
              aria-hidden="true"
            >
              <div className="flex h-fit flex-col gap-1 rounded-lg border border-border bg-foreground/50 p-1.5">
                {[0, 1, 2, 3].map((item) => (
                  <span
                    key={item}
                    className="h-10 animate-pulse rounded-md bg-foreground"
                  />
                ))}
              </div>
              <span className="h-40 animate-pulse rounded-md bg-foreground" />
            </div>
          ) : allRows.length === 0 ? (
            <p className="rounded-md border border-dashed border-border px-3 py-4 text-sm text-gray">
              No subjects found. Add subjects first to attach one.
            </p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
              <div className="flex h-fit flex-col gap-1 rounded-lg border border-border bg-foreground/50 p-1.5">
                <div className="flex items-center justify-between px-1.5 pb-1 pt-0.5 text-xs">
                  <span className="font-semibold text-gray">All subjects</span>
                  <span className="text-gray">
                    {allowGeneral && selectedSubjectIds.length === 0
                      ? "General"
                      : `${selectedSubjectIds.length} selected`}
                  </span>
                </div>
                {subjectError && (
                  <p
                    role="alert"
                    className="px-1.5 pb-1 text-xs font-medium text-danger"
                  >
                    {subjectError}
                  </p>
                )}
                <div
                  role="tablist"
                  aria-label="Subjects"
                  className="flex flex-col gap-1"
                >
                  {allRows.map((row) => {
                    const selected = isRowSelected(row);
                    const active = selected && row.key === resolvedActiveKey;
                    const complete = isWorkSubjectRowComplete(details[row.key]);
                    const selectedIndex = selectedRows.findIndex(
                      (item) => item.key === row.key,
                    );
                    const attachmentCount =
                      (existingAttachments[row.key]?.length ?? 0) +
                      (details[row.key]?.attachment?.length ?? 0);
                    return (
                      <div
                        key={row.key}
                        className={`flex items-center rounded-md transition-colors ${
                          active
                            ? "bg-background shadow-sm"
                            : selected
                              ? "bg-background/60"
                              : "hover:bg-background/60"
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={selected}
                          aria-label={
                            row.isGeneral
                              ? "Use General diary entry"
                              : selected
                                ? `${row.name} selected`
                                : `Select ${row.name}`
                          }
                          onClick={() => activateRow(row)}
                          className="flex cursor-pointer items-center py-2 pl-2.5 pr-1 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                        >
                          <span
                            aria-hidden="true"
                            className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                              selected
                                ? complete
                                  ? "bg-primary text-background"
                                  : "border border-warning bg-warning/10 text-warning"
                                : "border border-dashed border-border bg-background text-gray"
                            }`}
                          >
                            {selected ? (
                              complete ? (
                                <LuCheck size={12} strokeWidth={3} />
                              ) : (
                                selectedIndex + 1
                              )
                            ) : (
                              <LuPlus size={11} />
                            )}
                          </span>
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => activateRow(row)}
                          className={`flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-2 pl-1 pr-2.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary ${
                            active
                              ? "font-bold text-dark"
                              : selected
                                ? "text-dark"
                                : "text-gray"
                          }`}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">{row.name}</span>
                            {row.code && (
                              <span className="block truncate text-xs font-medium text-gray">
                                {row.code}
                              </span>
                            )}
                          </span>
                          {selected && attachmentCount > 0 && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-gray">
                              <LuPaperclip size={12} aria-hidden="true" />
                              {attachmentCount}
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="min-w-0">
                {resolvedActiveKey === null ? (
                  <p className="rounded-md border border-dashed border-border px-3 py-4 text-sm text-gray">
                    Select a subject from the list to add its work details.
                  </p>
                ) : (
                  selectedRows.map((row) => {
                    const complete = isWorkSubjectRowComplete(details[row.key]);
                    const rowAttachments = existingAttachments[row.key] ?? [];
                    return (
                      <div
                        key={row.key}
                        className={
                          row.key === resolvedActiveKey
                            ? "flex flex-col gap-4"
                            : "hidden"
                        }
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold text-dark">
                              {row.name}
                              {row.code && (
                                <span className="ml-1.5 text-xs font-medium text-gray">
                                  {row.code}
                                </span>
                              )}
                            </p>
                            <p className="mt-0.5 text-xs text-gray">
                              Title and description are needed to publish this
                              subject.
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <StatusBadge
                              variant={complete ? "success" : "warning"}
                            >
                              {complete ? "Complete" : "Incomplete"}
                            </StatusBadge>
                            {!row.isGeneral && (
                              <Button
                                variant="text"
                                danger
                                className="size-8! shrink-0 rounded-sm! p-0!"
                                onClick={() => setRemovingRow(row)}
                              >
                                <LuTrash2 size={16} aria-hidden="true" />
                                <span className="sr-only">
                                  Remove {row.name}
                                </span>
                              </Button>
                            )}
                          </div>
                        </div>

                        <Input
                          name={["details", row.key, "title"]}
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
                          name={["details", row.key, "chapter"]}
                          label="Chapter / Unit"
                          placeholder="e.g. Chapter 3 - Fractions"
                          rules={[
                            {
                              max: 200,
                              message:
                                "Chapter must be 200 characters or fewer.",
                            },
                          ]}
                        />

                        <TextArea
                          name={["details", row.key, "description"]}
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

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <Input
                            name={["details", row.key, "bookPage"]}
                            label="Book page"
                            placeholder="e.g. 45-47"
                            rules={[
                              {
                                max: 100,
                                message:
                                  "Book page must be 100 characters or fewer.",
                              },
                            ]}
                          />
                          <Input
                            name={["details", row.key, "exercise"]}
                            label="Exercise"
                            placeholder="e.g. Exercise 3.1"
                            rules={[
                              {
                                max: 200,
                                message:
                                  "Exercise must be 200 characters or fewer.",
                              },
                            ]}
                          />
                        </div>

                        <div className="flex flex-col gap-2">
                          <p className="text-sm font-semibold text-dark">
                            Attachments
                          </p>
                          {rowAttachments.length > 0 && (
                            <ul
                              role="list"
                              className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border"
                            >
                              {rowAttachments.map((attachment) => (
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
                                  <Button
                                    variant="text"
                                    danger
                                    className="size-8! shrink-0 rounded-sm! p-0!"
                                    onClick={() =>
                                      removeAttachment(row.key, attachment.id)
                                    }
                                  >
                                    <LuTrash2 size={16} aria-hidden="true" />
                                    <span className="sr-only">
                                      Remove {attachment.name}
                                    </span>
                                  </Button>
                                </li>
                              ))}
                            </ul>
                          )}
                          {rowAttachments.length < 5 ? (
                            <>
                              <FileUpload
                                name={["details", row.key, "attachment"]}
                                maxSizeMB={5}
                              />
                              <p className="flex items-center gap-1.5 text-xs text-gray">
                                <LuUpload size={12} aria-hidden="true" />
                                PDF or image up to 5 MB. It is uploaded when you
                                save.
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
                    );
                  })
                )}
              </div>
            </div>
          )}
        </SectionCard>
      </Form>

      <SuccessDialog
        open={successMessage !== null}
        title="Saved"
        message={successMessage ?? ""}
        onClose={() => setSuccessMessage(null)}
        afterClose={goBack}
      />
      <ErrorDialog
        open={errorMessage !== null}
        title={errorTitle}
        message={errorMessage ?? ""}
        onClose={() => setErrorMessage(null)}
      />
      <DeleteDialog
        open={removingRow !== null}
        title="Remove subject?"
        message={
          removingRow
            ? `Remove ${removingRow.name} from this entry?`
            : "Remove this subject from the entry?"
        }
        description="Its entered details will not be saved with this entry."
        okText="Remove"
        onClose={() => setRemovingRow(null)}
        onConfirm={confirmRemoveRow}
      />
    </div>
  );
}

export default function WorkEntryForm() {
  const router = useRouter();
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
      <div>
        <PageHeader
          title={title}
          breadcrumbs={[
            { title: "Work Management", href: listHref },
            { title },
          ]}
        />
        <Alert
          type="error"
          role="alert"
          message={
            notFound ? "Work entry not found." : "Unable to load work entry."
          }
        />
        {!notFound && (
          <div className="mt-3 flex gap-2">
            <Button variant="link" onClick={() => void refetch()}>
              Retry
            </Button>
            <Button variant="link" onClick={() => router.push(listHref)}>
              Back to list
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (!entryId && !canCreate) {
    return (
      <FormPageMessage
        title={title}
        message="You do not have permission to add work entries."
      />
    );
  }

  if (entryId && !canEdit) {
    return (
      <FormPageMessage
        title={title}
        message="You do not have permission to edit work entries."
      />
    );
  }

  if (entry && !entry.canManage) {
    return (
      <FormPageMessage
        title={title}
        message="You can only change work entries you created."
      />
    );
  }

  return (
    <WorkEntryFormContent
      key={entry?.id ?? `new-${type}`}
      type={type}
      entry={entry}
      onRefetch={refetch}
    />
  );
}
