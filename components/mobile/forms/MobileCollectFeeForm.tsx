"use client";

import { useEffect, useState } from "react";
import dayjs from "dayjs";
import type { Dayjs } from "dayjs";
import { Checkbox, Form } from "antd";
import { isAxiosError } from "axios";
import Button from "@/components/ui/Button";
import DatePicker from "@/components/ui/DatePicker";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import StatusBadge from "@/components/ui/StatusBadge";
import TextArea from "@/components/ui/TextArea";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import {
  feeMethodOptions,
  feeStatusVariants,
  formatPeriod,
  formatRupees,
} from "@/constants/fees";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useDebounce } from "@/hooks/useDebounce";
import {
  useFeesControllerCollect,
  useFeesControllerOutstanding,
  useStudentsControllerFindAll,
} from "@/app/api/endpoints";
import type { OutstandingFeeRowDto } from "@/app/api/schemas";

type MobileCollectFeeFormProps = {
  open: boolean;
  studentId?: string | null;
  onClose: () => void;
  onSaved: (result: {
    message: string;
    paymentId: string;
    print: boolean;
  }) => void | Promise<void>;
};

const amount = (value: unknown) => Math.max(0, Number(value) || 0);

function getErrorMessage(error: unknown, fallback: string) {
  if (!isAxiosError(error)) {
    return error instanceof Error ? error.message : fallback;
  }

  const body = error.response?.data as
    | { message?: string; data?: { errors?: string[] } }
    | undefined;

  return body?.data?.errors?.[0] ?? body?.message ?? fallback;
}

export default function MobileCollectFeeForm({
  open,
  studentId,
  onClose,
  onSaved,
}: MobileCollectFeeFormProps) {
  const [form] = Form.useForm();
  const { options: classOptions } = useClassDropdown();

  const [selectedStudentId, setSelectedStudentId] = useState<
    string | undefined
  >(studentId ?? undefined);
  const [studentSearch, setStudentSearch] = useState("");
  const debouncedSearch = useDebounce(studentSearch, 350);
  const [selectedIdsFor, setSelectedIdsFor] = useState<{
    studentId?: string;
    ids: string[];
    explicit: boolean;
  }>({ ids: [], explicit: false });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savingMode, setSavingMode] = useState<"save" | "print" | null>(null);

  const discount = Form.useWatch("discount", form);
  const paymentDate = Form.useWatch("paymentDate", form) as
    | Dayjs
    | undefined;

  const query = debouncedSearch.trim();
  const { data: studentsResponse, isFetching: searchingStudents } =
    useStudentsControllerFindAll(
      { searchKey: query || undefined, limit: 5, offset: 0 },
      { query: { enabled: open && query.length >= 2 } },
    );

  const {
    data: outstanding,
    isFetching: loadingOutstanding,
    isError: outstandingError,
    refetch: refetchOutstanding,
  } = useFeesControllerOutstanding(selectedStudentId ?? "", {
    query: { enabled: open && Boolean(selectedStudentId) },
  });

  const { mutateAsync: collect } = useFeesControllerCollect();

  const classNameById = Object.fromEntries(
    classOptions.map((option) => [option.value, option.label]),
  );

  const rows = outstanding?.data ?? [];
  const student = outstanding?.student;
  const studentName = student?.name;
  const selectedIds =
    selectedIdsFor.explicit && selectedIdsFor.studentId === selectedStudentId
      ? selectedIdsFor.ids
      : rows.map((row) => row.id);

  useEffect(() => {
    if (!open) return;

    setSelectedStudentId(studentId ?? undefined);
    setSelectedIdsFor({
      studentId: studentId ?? undefined,
      ids: [],
      explicit: false,
    });
    setStudentSearch("");
    setSubmitError(null);
    setSavingMode(null);
    form.resetFields();
    form.setFieldsValue({
      method: "Cash",
      discount: "0",
      paymentDate: dayjs(),
      studentSearch: "",
    });
  }, [open, studentId, form]);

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
    setSelectedIdsFor({
      studentId: selectedStudentId,
      ids: next,
      explicit: true,
    });
  }

  function selectStudent(id: string) {
    setSelectedStudentId(id);
    setSelectedIdsFor({ studentId: id, ids: [], explicit: false });
    setStudentSearch("");
    form.setFieldValue(
      "studentSearch",
      student?.id === id ? student.name : "",
    );
    form.setFieldValue("discount", "0");
    setSubmitError(null);
  }

  async function handleSave(print: boolean) {
    if (!selectedStudentId) {
      setSubmitError("Select a student before saving the payment.");
      return;
    }
    if (selectedIds.length === 0) {
      setSubmitError("Select at least one month to collect.");
      return;
    }

    setSubmitError(null);
    setSavingMode(print ? "print" : "save");
    try {
      const response = await collect({
        data: {
          studentId: selectedStudentId,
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

      await onSaved({
        message: `Payment saved successfully. Receipt No. ${response.data.receiptNo}.`,
        paymentId: response.data.id,
        print,
      });
    } catch (error) {
      setSubmitError(
        getErrorMessage(
          error,
          "Unable to save the payment. Please try again.",
        ),
      );
    } finally {
      setSavingMode(null);
    }
  }

  const saving = savingMode !== null;

  return (
    <MobileSheet
      open={open}
      onClose={() => {
        if (!saving) onClose();
      }}
      title="Collect fee"
      closeLabel="Close collect fee"
      forceRender
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          method: "Cash",
          discount: "0",
          paymentDate: dayjs(),
        }}
        requiredMark={false}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="-mx-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-1 [&_.ant-form-item]:mb-0">
          <h3 className="text-sm font-semibold text-dark">Student</h3>
          <Input
            name="studentSearch"
            placeholder="Search student name or roll no."
            allowClear
            ariaLabel="Search student"
            onChange={(event) => {
              setStudentSearch(event.target.value);
              setSubmitError(null);
            }}
          />
          {query.length >= 2 && (
            <ul
              role="list"
              className="divide-y divide-border overflow-hidden rounded-lg border border-border"
            >
              {searchingStudents ? (
                <li className="px-3 py-2.5 text-sm text-gray">
                  Searching...
                </li>
              ) : (studentsResponse?.data ?? []).length ? (
                (studentsResponse?.data ?? []).map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary active:bg-foreground"
                      onClick={() => selectStudent(item.id)}
                    >
                      <span
                        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success/10 font-bold text-primary"
                        aria-hidden="true"
                      >
                        {item.firstName.charAt(0)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-dark">
                          {item.firstName} {item.lastName}
                        </span>
                        <span className="block truncate text-xs text-gray">
                          {classNameById[item.classId] ?? "Class"} · Roll{" "}
                          {item.roll}
                        </span>
                      </span>
                    </button>
                  </li>
                ))
              ) : (
                <li className="px-3 py-2.5 text-sm text-gray">
                  No students found.
                </li>
              )}
            </ul>
          )}

          {student ? (
            <div className="flex items-center gap-3 rounded-lg bg-foreground p-3">
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success/10 font-bold text-primary"
                aria-hidden="true"
              >
                {student.name.charAt(0)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-dark">
                  {student.name}
                </p>
                <p className="truncate text-xs text-gray">
                  {student.className}
                  {student.sectionName ? ` (${student.sectionName})` : ""} ·
                  Roll {student.roll} · Guardian: {student.guardian}
                </p>
              </div>
            </div>
          ) : (
            <p className="rounded-md border border-dashed border-border px-3 py-2.5 text-xs text-gray">
              {loadingOutstanding
                ? "Loading student..."
                : outstandingError
                  ? "Unable to load this student's fees. Please try again."
                  : "Search and select a student to see outstanding months."}
            </p>
          )}

          <h3 className="text-sm font-semibold text-dark">
            Outstanding fees
          </h3>
          {!selectedStudentId ? (
            <p className="text-xs text-gray">
              Select a student to list outstanding months.
            </p>
          ) : loadingOutstanding ? (
            <p role="status" className="text-xs text-gray">
              Loading outstanding fees...
            </p>
          ) : outstandingError ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/5 px-3 py-2.5 text-xs text-danger"
            >
              <span>Unable to load outstanding fees.</span>
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => void refetchOutstanding()}
              >
                Retry
              </button>
            </div>
          ) : rows.length === 0 ? (
            <p className="rounded-md border border-dashed border-border px-3 py-2.5 text-xs text-gray">
              All dues for the recent months are cleared.
            </p>
          ) : (
            <ul role="list" className="flex flex-col gap-2">
              {rows.map((row) => {
                const checked = selectedIds.includes(row.id);

                return (
                  <li
                    key={row.id}
                    className="flex items-start gap-3 rounded-lg border border-border p-3"
                  >
                    <Checkbox
                      checked={checked}
                      onChange={() => toggleMonth(row)}
                      aria-label={`Select ${formatPeriod(row.period)} ${row.kind} fee`}
                    />
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      onClick={() => toggleMonth(row)}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-bold text-dark">
                          {formatPeriod(row.period)}
                        </p>
                        <StatusBadge variant="neutral">{row.kind}</StatusBadge>
                        <StatusBadge variant={feeStatusVariants[row.status]}>
                          {row.status}
                        </StatusBadge>
                      </div>
                      {row.heads.length > 0 && (
                        <p className="mt-0.5 text-xs text-gray">
                          {row.heads.join(" + ")}
                        </p>
                      )}
                      <p className="mt-0.5 text-xs text-gray">
                        Total {formatRupees(row.total)} · Balance{" "}
                        <span className="font-semibold text-dark">
                          {formatRupees(row.balance)}
                        </span>
                        {row.lateFine > 0
                          ? ` · Fine ${formatRupees(row.lateFine)}`
                          : ""}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <h3 className="text-sm font-semibold text-dark">Payment</h3>
          <div className="grid grid-cols-2 gap-3">
            <Select
              name="method"
              label="Method"
              options={feeMethodOptions}
              showSearch={false}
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

          <h3 className="text-sm font-semibold text-dark">Payment summary</h3>
          <dl className="flex flex-col gap-2.5 rounded-lg border border-border p-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-gray">Selected fees</dt>
              <dd className="font-semibold text-dark">{selectedIds.length}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-gray">Balance</dt>
              <dd className="font-semibold text-dark">
                {formatRupees(balanceTotal)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-gray">Late fine</dt>
              <dd className="font-semibold text-dark">
                {formatRupees(fineTotal)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-gray">Discount</dt>
              <dd className="font-semibold text-dark">
                {formatRupees(discountAmount)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-border pt-2.5 font-extrabold text-dark">
              <dt>Total payable</dt>
              <dd>{formatRupees(totalPayable)}</dd>
            </div>
          </dl>

          {submitError && (
            <p
              role="alert"
              className="rounded-md bg-danger/10 px-3 py-2 text-sm font-semibold text-danger"
            >
              {submitError}
            </p>
          )}
        </div>

        <div className="mt-3 flex shrink-0 flex-col gap-2 border-t border-border pt-3">
          <div className="flex gap-2">
            <Button
              fullWidth
              variant="secondary"
              disabled={saving}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              fullWidth
              loading={savingMode === "save"}
              disabled={saving}
              onClick={() => void handleSave(false)}
            >
              Save payment
            </Button>
          </div>
          <Button
            fullWidth
            variant="secondary"
            loading={savingMode === "print"}
            disabled={saving}
            onClick={() => void handleSave(true)}
          >
            Save & print receipt
          </Button>
        </div>
      </Form>
    </MobileSheet>
  );
}
