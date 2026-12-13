"use client";

import { useEffect, useState } from "react";
import dayjs from "dayjs";
import type { Dayjs } from "dayjs";
import { Checkbox, Form } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { LuPrinter, LuSave, LuX } from "react-icons/lu";
import Button from "@/components/ui/Button";
import DatePicker from "@/components/ui/DatePicker";
import Input from "@/components/ui/Input";
import SectionCard from "@/components/ui/SectionCard";
import Select from "@/components/ui/Select";
import StatusBadge from "@/components/ui/StatusBadge";
import TextArea from "@/components/ui/TextArea";
import PageHeader from "@/components/shared/PageHeader";
import ErrorDialog from "@/components/shared/ErrorDialog";
import SuccessDialog from "@/components/shared/SuccessDialog";
import {
  feeMethodOptions,
  feeStatusVariants,
  formatPeriod,
  formatRupees,
} from "@/constants/fees";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useDebounce } from "@/hooks/useDebounce";
import { useRolePermission } from "@/hooks/useRolePermission";
import {
  useFeesControllerCollect,
  useFeesControllerOutstanding,
  useStudentsControllerFindAll,
} from "@/app/api/endpoints";
import type { OutstandingFeeRowDto } from "@/app/api/schemas";

type Feedback = {
  tone: "success" | "error";
  message: string;
  paymentId?: string;
};

const amount = (value: unknown) => Math.max(0, Number(value) || 0);

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error !== "object" || error === null) {
    return error instanceof Error ? error.message : fallback;
  }
  const body = (error as { response?: { data?: unknown } }).response?.data as
    | { message?: string; data?: { errors?: string[] } }
    | undefined;
  return body?.data?.errors?.[0] ?? body?.message ?? fallback;
}

export default function CollectFee() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { canCreate } = useRolePermission("fees");
  const { options: classOptions } = useClassDropdown();

  const [form] = Form.useForm();
  const studentId = searchParams.get("studentId") ?? undefined;
  const [studentSearch, setStudentSearch] = useState("");
  const debouncedSearch = useDebounce(studentSearch, 350);
  const [selectedIdsFor, setSelectedIdsFor] = useState<{
    studentId?: string;
    ids: string[];
    explicit: boolean;
  }>({ ids: [], explicit: false });
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [printAfterSave, setPrintAfterSave] = useState(false);

  const discount = Form.useWatch("discount", form);
  const paymentDate = Form.useWatch("paymentDate", form) as
    | Dayjs
    | undefined;

  const query = debouncedSearch.trim();
  const { data: studentsResponse, isFetching: searchingStudents } =
    useStudentsControllerFindAll(
      { searchKey: query || undefined, limit: 5, offset: 0 },
      { query: { enabled: query.length >= 2 } },
    );

  const {
    data: outstanding,
    isFetching: loadingOutstanding,
    isError: outstandingError,
    refetch: refetchOutstanding,
  } = useFeesControllerOutstanding(studentId ?? "", {
    query: { enabled: Boolean(studentId) },
  });

  const { mutateAsync: collect, isPending: saving } = useFeesControllerCollect();

  const classNameById = Object.fromEntries(
    classOptions.map((option) => [option.value, option.label]),
  );

  const rows = outstanding?.data ?? [];
  const student = outstanding?.student;
  const studentName = student?.name;
  const selectedIds =
    selectedIdsFor.explicit && selectedIdsFor.studentId === studentId
      ? selectedIdsFor.ids
      : rows.map((row) => row.id);

  useEffect(() => {
    if (!studentName) return;
    form.setFieldValue("studentSearch", studentName);
  }, [studentName, form]);

  const selectedRows = rows.filter((row) => selectedIds.includes(row.id));
  const balanceTotal = selectedRows.reduce((sum, row) => sum + row.balance, 0);
  const fineTotal = selectedRows.reduce((sum, row) => sum + row.lateFine, 0);
  const discountAmount = Math.min(amount(discount), balanceTotal + fineTotal);
  const totalPayable = Math.max(
    0,
    balanceTotal + fineTotal - discountAmount,
  );

  function toggleMonth(row: OutstandingFeeRowDto) {
    const next = selectedIds.includes(row.id)
      ? selectedIds.filter((id) => id !== row.id)
      : [...selectedIds, row.id];
    setSelectedIdsFor({ studentId, ids: next, explicit: true });
  }

  function selectStudent(id: string) {
    if (id !== studentId) {
      router.replace(`/fees/collect?studentId=${encodeURIComponent(id)}`);
    }
    setSelectedIdsFor({ studentId: id, ids: [], explicit: false });
    setStudentSearch("");
    form.setFieldValue(
      "studentSearch",
      student?.id === id ? student.name : "",
    );
    form.setFieldValue("discount", "0");
  }

  async function handleSave(print: boolean) {
    if (!studentId) {
      setFeedback({
        tone: "error",
        message: "Select a student before saving the payment.",
      });
      return;
    }
    if (selectedIds.length === 0) {
      setFeedback({
        tone: "error",
        message: "Select at least one month to collect.",
      });
      return;
    }

    setPrintAfterSave(print);
    try {
      const response = await collect({
        data: {
          studentId,
          studentFeeIds: selectedIds,
          method: form.getFieldValue("method") ?? "Cash",
          discount: discountAmount,
          reference: form.getFieldValue("reference")?.trim() || undefined,
          paidAt:
            (paymentDate as Dayjs | undefined)?.format("YYYY-MM-DD") ??
            dayjs().format("YYYY-MM-DD"),
          remarks: form.getFieldValue("remarks")?.trim() || undefined,
        },
      });

      setFeedback({
        tone: "success",
        message: `Payment saved successfully. Receipt No. ${response.data.receiptNo}.`,
        paymentId: response.data.id,
      });
    } catch (error) {
      setFeedback({
        tone: "error",
        message: getErrorMessage(
          error,
          "Unable to save the payment. Please try again.",
        ),
      });
    }
  }

  return (
    <>
      <PageHeader
        title="Collect fee"
        subtitle="Record a payment and generate a receipt"
        compactMobile
        breadcrumbs={[{ title: "Fees", href: "/fees" }, { title: "Collect" }]}
        actions={
          <div className="flex gap-2 sm:gap-3">
            <Button
              variant="secondary"
              className="size-11! p-0! sm:h-11! sm:w-auto! sm:px-4!"
              onClick={() => router.push("/fees")}
            >
              <LuX size={18} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Cancel</span>
            </Button>
            <Button
              variant="secondary"
              className="size-11! p-0! sm:h-11! sm:w-auto! sm:px-4!"
              loading={saving}
              disabled={!canCreate}
              onClick={() => void handleSave(false)}
            >
              <LuSave size={18} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Save payment</span>
            </Button>
            <Button
              className="size-11! p-0! sm:h-11! sm:w-auto! sm:px-4!"
              loading={saving}
              disabled={!canCreate}
              onClick={() => void handleSave(true)}
            >
              <LuPrinter size={18} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">
                Save and print receipt
              </span>
            </Button>
          </div>
        }
      />

      <Form
        form={form}
        layout="vertical"
        initialValues={{
          method: "Cash",
          discount: "0",
          paymentDate: dayjs(),
        }}
      >
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(18rem,1fr)]">
          <div className="flex min-w-0 flex-col gap-5">
            <SectionCard title="Student" className="h-auto!">
              <div className="relative">
                <Input
                  name="studentSearch"
                  label="Search student"
                  placeholder="Name or roll no."
                  allowClear
                  onChange={(event) => setStudentSearch(event.target.value)}
                />
                {query.length >= 2 && (
                  <div className="absolute top-full z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-sm border border-border bg-background shadow-lg">
                    {searchingStudents ? (
                      <p className="px-4 py-3 text-sm text-gray">
                        Searching...
                      </p>
                    ) : (studentsResponse?.data ?? []).length ? (
                      (studentsResponse?.data ?? []).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="flex w-full items-center gap-3 border-b border-border px-4 py-3 text-left last:border-b-0 hover:bg-foreground focus-visible:bg-foreground focus-visible:outline-2 focus-visible:outline-primary"
                          onClick={() => selectStudent(item.id)}
                        >
                          <span
                            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success/10 font-bold text-primary"
                            aria-hidden="true"
                          >
                            {item.firstName.charAt(0)}
                          </span>
                          <span className="min-w-0">
                            <span className="block font-semibold text-dark">
                              {item.firstName} {item.lastName}
                            </span>
                            <span className="block text-xs text-gray">
                              {classNameById[item.classId] ?? "Class"} · Roll{" "}
                              {item.roll}
                            </span>
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="px-4 py-3 text-sm text-gray">
                        No students found.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {student ? (
                <div className="mt-4 flex items-center gap-3 rounded-lg bg-foreground p-4">
                  <span
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success/10 font-bold text-primary"
                    aria-hidden="true"
                  >
                    {student.name.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-dark">{student.name}</p>
                    <p className="text-sm text-gray">
                      {student.className}
                      {student.sectionName ? ` (${student.sectionName})` : ""} ·
                      Roll {student.roll} · Guardian: {student.guardian}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-4 rounded-md border border-dashed border-border px-4 py-3 text-sm text-gray">
                  {loadingOutstanding
                    ? "Loading student..."
                    : outstandingError
                      ? "Unable to load this student's fees. Please try again."
                      : "Search and select a student to see outstanding months."}
                </p>
              )}
            </SectionCard>

            <SectionCard title="Outstanding fees" className="h-auto!">
              {!studentId ? (
                <p className="text-sm text-gray">
                  Select a student to list outstanding months.
                </p>
              ) : loadingOutstanding ? (
                <p role="status" className="text-sm text-gray">
                  Loading outstanding fees...
                </p>
              ) : outstandingError ? (
                <div
                  role="alert"
                  className="flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
                >
                  <span>Unable to load outstanding fees.</span>
                  <button
                    type="button"
                    className="font-bold underline"
                    onClick={() => void refetchOutstanding()}
                  >
                    Retry
                  </button>
                </div>
              ) : rows.length === 0 ? (
                <p className="rounded-md border border-dashed border-border px-4 py-3 text-sm text-gray">
                  All dues for the recent months are cleared.
                </p>
              ) : (
                <ul role="list" className="divide-y divide-border">
                  {rows.map((row) => {
                    const checked = selectedIds.includes(row.id);
                    return (
                      <li
                        key={row.id}
                        className="flex items-center gap-3 py-3"
                      >
                        <Checkbox
                          checked={checked}
                          onChange={() => toggleMonth(row)}
                          aria-label={`Select ${formatPeriod(row.period)} ${row.kind} fee`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-dark">
                              {formatPeriod(row.period)}
                            </p>
                            <StatusBadge variant="neutral">
                              {row.kind}
                            </StatusBadge>
                          </div>
                          {row.heads.length > 0 && (
                            <p className="mt-0.5 text-xs text-gray">
                              {row.heads.join(" + ")}
                            </p>
                          )}
                          <p className="text-xs text-gray">
                            Total {formatRupees(row.total)} · Balance{" "}
                            <span className="font-semibold text-dark">
                              {formatRupees(row.balance)}
                            </span>
                            {row.lateFine > 0
                              ? ` · Fine ${formatRupees(row.lateFine)}`
                              : ""}
                          </p>
                        </div>
                        <StatusBadge variant={feeStatusVariants[row.status]}>
                          {row.status}
                        </StatusBadge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </SectionCard>

            <SectionCard title="Payment" className="h-auto!">
              <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                <Select
                  name="method"
                  label="Method"
                  showSearch={false}
                  options={feeMethodOptions}
                  isRequird
                />
                <DatePicker name="paymentDate" label="Payment date" />
                <Input
                  name="reference"
                  label="Reference no."
                  placeholder="Txn / cheque no."
                />
                <Input
                  name="discount"
                  label="Discount (Rs.)"
                  type="number"
                  placeholder="0"
                />
              </div>
              <TextArea name="remarks" label="Remarks" rows={2} />
            </SectionCard>
          </div>

          <SectionCard title="Payment summary" className="h-auto!">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt>Selected fees</dt>
                <dd>{selectedIds.length}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>Balance</dt>
                <dd>{formatRupees(balanceTotal)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>Late fine</dt>
                <dd>{formatRupees(fineTotal)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>Discount</dt>
                <dd>{formatRupees(discountAmount)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-border pt-4 font-extrabold text-dark">
                <dt>Total payable</dt>
                <dd>{formatRupees(totalPayable)}</dd>
              </div>
            </dl>
          </SectionCard>
        </div>
      </Form>

      <SuccessDialog
        open={feedback?.tone === "success"}
        message={feedback?.tone === "success" ? feedback.message : ""}
        onClose={() => {
          const paymentId = feedback?.paymentId;
          setFeedback(null);
          if (paymentId && printAfterSave) {
            router.push(`/fees/receipt?paymentId=${paymentId}&print=1`);
          } else {
            router.push("/fees");
          }
        }}
      />
      <ErrorDialog
        open={feedback?.tone === "error"}
        message={feedback?.tone === "error" ? feedback.message : ""}
        onClose={() => setFeedback(null)}
      />
    </>
  );
}
