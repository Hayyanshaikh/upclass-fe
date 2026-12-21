"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import type { Dayjs } from "dayjs";
import ErrorDialog from "@/components/shared/ErrorDialog";
import PageHeader from "@/components/shared/PageHeader";
import SuccessDialog from "@/components/shared/SuccessDialog";
import TableToolbar from "@/components/shared/TableToolbar";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Loader from "@/components/ui/Loader";
import StatCard from "@/components/ui/StatCard";
import {
  useStudentAttendanceControllerFindAll,
  useStudentAttendanceControllerSaveBulk,
} from "@/app/api/endpoints";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useClassSectionDropdown } from "@/hooks/useClassSectionDropdown";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useTable } from "@/hooks/useTable";
import {
  getStudentAttendanceErrorMessage,
  studentAttendanceRowManipulator,
  studentAttendanceStatusValue,
} from "@/lib/api/student-attendance";
import type { FilterField } from "@/types/table-toolbar";
import type { AttendanceRow, AttendanceStatus } from "@/types/attendance";

// Backend pages the roster at 10 by default; load the whole class so one save covers every student.
const ROSTER_LIMIT = 200;

const statusButtons: {
  value: AttendanceStatus;
  label: string;
  short: string;
  selected: string;
  idle: string;
  avatar: string;
}[] = [
  {
    value: "Present",
    label: "Present",
    short: "P",
    selected: "border-primary bg-primary text-background",
    idle: "border-primary/30 bg-primary/10 text-primary",
    avatar: "bg-primary/10 text-primary",
  },
  {
    value: "Absent",
    label: "Absent",
    short: "A",
    selected: "border-danger bg-danger text-background",
    idle: "border-danger/30 bg-danger/10 text-danger",
    avatar: "bg-danger/10 text-danger",
  },
  {
    value: "Late",
    label: "Late",
    short: "L",
    selected: "border-warning bg-warning text-background",
    idle: "border-warning/30 bg-warning/10 text-warning",
    avatar: "bg-warning/10 text-warning",
  },
  {
    value: "Leave",
    label: "Leave",
    short: "Le",
    selected: "border-gray bg-gray text-background",
    idle: "border-gray/30 bg-gray/10 text-gray",
    avatar: "bg-gray/10 text-gray",
  },
];

export default function StudentAttendance() {
  const router = useRouter();
  const { canCreate } = useRolePermission("student_attendance");
  const [form] = Form.useForm();
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const { filters, setFilters } = useTable<{
    classId?: string;
    classSectionId?: string;
    date?: Dayjs | null;
  }>({ initialFilters: { date: dayjs() } });

  const { options: classOptions } = useClassDropdown();
  const { options: sectionOptions } = useClassSectionDropdown(filters.classId);

  useEffect(() => {
    if (filters.classId || classOptions.length === 0) return;
    setFilters({ classId: classOptions[0].value });
  }, [classOptions, filters.classId, setFilters]);

  const classId = filters.classId ?? "";
  const date = filters.date ?? null;
  const dateValue = date?.format("YYYY-MM-DD") ?? "";

  const { data, isFetching, error, refetch } =
    useStudentAttendanceControllerFindAll(
      {
        classId,
        classSectionId: filters.classSectionId,
        date: dateValue,
        limit: ROSTER_LIMIT,
      },
      { query: { enabled: Boolean(classId && dateValue) } },
    );

  const rows = studentAttendanceRowManipulator(data?.data);

  useEffect(() => {
    if (!data) return;

    const nextStatuses: Record<string, AttendanceStatus> = {};
    const remarks: Record<string, string> = {};

    for (const row of studentAttendanceRowManipulator(data.data)) {
      nextStatuses[row.id] = row.status;
      remarks[row.id] = row.remarks;
    }

    setStatuses(nextStatuses);
    form.setFieldsValue({ remarks });
  }, [data, form]);

  const { mutateAsync: saveAttendance, isPending: isSaving } =
    useStudentAttendanceControllerSaveBulk();

  const counts: Record<AttendanceStatus, number> = {
    Present: 0,
    Absent: 0,
    Late: 0,
    Leave: 0,
  };

  for (const row of rows) {
    counts[statuses[row.id] ?? row.status] += 1;
  }

  function markAllPresent() {
    setStatuses(
      Object.fromEntries(
        rows.map((row) => [row.id, "Present" as AttendanceStatus]),
      ),
    );
  }

  async function handleSave() {
    if (!classId || !dateValue || isSaving) return;

    const remarks = (form.getFieldValue("remarks") ?? {}) as Record<
      string,
      string | undefined
    >;

    try {
      const result = await saveAttendance({
        data: {
          classId,
          date: dateValue,
          records: rows.map((row) => ({
            studentId: row.id,
            status: studentAttendanceStatusValue(
              statuses[row.id] ?? row.status,
            ),
            remarks: remarks[row.id] || undefined,
          })),
        },
      });

      setSavedMessage(
        result.message || `${rows.length} students' attendance saved.`,
      );
      void refetch();
    } catch (error) {
      setSaveError(
        getStudentAttendanceErrorMessage(
          error,
          "Unable to save attendance. Please try again.",
        ),
      );
    }
  }

  const filterFields: FilterField[] = [
    {
      name: "classId",
      label: "Class",
      placeholder: "Select class",
      options: classOptions,
      allowClear: false,
      onChange: () => setFilters({ classSectionId: undefined }),
    },
    {
      name: "classSectionId",
      label: "Section",
      placeholder: "All sections",
      options: sectionOptions,
      allowClear: true,
    },
    {
      type: "date",
      name: "date",
      label: "Date",
      pastOnly: true,
    },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Attendance"
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              onClick={() => router.push("/attendance/students/report")}
            >
              View report
            </Button>
            {canCreate && (
              <>
                <Button
                  variant="secondary"
                  disabled={rows.length === 0}
                  onClick={markAllPresent}
                >
                  Mark all present
                </Button>
                <Button
                  loading={isSaving}
                  disabled={!classId || !dateValue || rows.length === 0}
                  onClick={() => void handleSave()}
                >
                  Save attendance
                </Button>
              </>
            )}
          </div>
        }
      />

      <TableToolbar
        showSearch={false}
        filterFields={filterFields}
        filterValues={filters}
        onValuesChange={(changed) =>
          setFilters(changed as Partial<typeof filters>)
        }
      />

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <StatCard size="sm" title="Total" value={rows.length} />
        <StatCard size="sm" title="Present" value={counts.Present} />
        <StatCard size="sm" title="Absent" value={counts.Absent} />
        <StatCard size="sm" title="Late" value={counts.Late} />
        <StatCard size="sm" title="Leave" value={counts.Leave} />
      </div>

      {Boolean(error) && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <span>Unable to load student attendance.</span>
          <Button variant="link" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      )}

      <Form form={form} component={false}>
        <div className="mt-4 min-h-0 flex-1 overflow-y-auto pb-1">
          {isFetching && rows.length === 0 ? (
            <Loader fullscreen={false} tip="Loading attendance..." />
          ) : rows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-gray">
              No students found for this class and date.
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 ${
                isFetching ? "opacity-60" : ""
              }`}
            >
              {rows.map((row) => {
                const selectedStatus = statuses[row.id] ?? row.status;
                const avatarTint =
                  statusButtons.find((option) => option.value === selectedStatus)
                    ?.avatar ?? "bg-primary/10 text-primary";

                return (
                  <article
                    key={row.id}
                    className="rounded-xl border border-border bg-background p-3 transition-colors hover:border-primary/40"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${avatarTint}`}
                      >
                        {row.name.charAt(0)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-dark">
                          {row.name}
                        </p>
                        <p className="text-xs text-gray">Roll {row.roll}</p>
                      </div>
                      <div
                        role="radiogroup"
                        aria-label={`Attendance for ${row.name}`}
                        className="flex shrink-0 items-center gap-1.5"
                      >
                        {statusButtons.map(
                          ({ value, label, short, selected, idle }) => {
                            const isSelected = selectedStatus === value;

                            return (
                              <button
                                key={value}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                aria-label={`${label} for ${row.name}`}
                                title={label}
                                disabled={!canCreate}
                                onClick={() =>
                                  setStatuses((previous) => ({
                                    ...previous,
                                    [row.id]: value,
                                  }))
                                }
                                className={`flex size-7 items-center justify-center rounded-full border text-[11px] font-bold leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                                  isSelected ? selected : idle
                                } ${canCreate ? "cursor-pointer hover:opacity-75" : "cursor-default"}`}
                              >
                                {short}
                              </button>
                            );
                          },
                        )}
                      </div>
                    </div>
                    <div className="mt-2">
                      <Input
                        name={["remarks", row.id]}
                        placeholder="Remarks"
                        ariaLabel={`Remarks for ${row.name}`}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </Form>

      <SuccessDialog
        open={savedMessage !== null}
        title="Attendance saved"
        message={savedMessage ?? ""}
        onClose={() => setSavedMessage(null)}
      />
      <ErrorDialog
        open={saveError !== null}
        title="Unable to save attendance"
        message={saveError ?? ""}
        onClose={() => setSaveError(null)}
      />
    </div>
  );
}
