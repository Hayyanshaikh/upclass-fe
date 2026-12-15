"use client";

import dayjs from "dayjs";
import { LuTrash2 } from "react-icons/lu";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import IconButton from "@/components/mobile/ui/MobileIconButton";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import { DISPLAY_DATE } from "@/constants/date-formats";
import { examGradingOptions } from "@/constants/exam-form";
import { examStatusVariants } from "@/constants/exams";
import type { ExamDto } from "@/app/api/schemas";

type MobileExamDetailsSheetProps = {
  open: boolean;
  exam: ExamDto | null;
  canEdit?: boolean;
  canDelete?: boolean;
  onClose: () => void;
  onEdit: () => void;
  onEnterMarks: () => void;
  onDelete: () => void;
};

export default function MobileExamDetailsSheet({
  open,
  exam,
  canEdit = false,
  canDelete = false,
  onClose,
  onEdit,
  onEnterMarks,
  onDelete,
}: MobileExamDetailsSheetProps) {
  const summary = exam
    ? [
        { label: "Type", value: exam.type },
        { label: "Classes", value: exam.classes },
        { label: "Term", value: exam.term ?? "—" },
        { label: "Academic year", value: exam.academicYear ?? "—" },
        {
          label: "Start date",
          value: dayjs(exam.startDate).format(DISPLAY_DATE),
        },
        { label: "End date", value: dayjs(exam.endDate).format(DISPLAY_DATE) },
      ]
    : [];
  const grading = exam
    ? [
        {
          label: "Passing percentage",
          value: `${exam.passingPercentage}%`,
        },
        {
          label: "Grading scale",
          value:
            examGradingOptions.find(
              (option) => option.value === exam.gradingScale,
            )?.label ?? exam.gradingScale,
        },
        {
          label: "Show rank on result card",
          value: exam.showRank ? "Yes" : "No",
        },
        {
          label: "Notify parents on publish",
          value: exam.notifyParents ? "Yes" : "No",
        },
      ]
    : [];

  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title="Exam details"
      closeLabel="Close exam details"
    >
      <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4">
        {exam && (
          <div className="flex flex-col gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-dark">{exam.name}</h3>
                <StatusBadge variant={examStatusVariants[exam.status]}>
                  {exam.status}
                </StatusBadge>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-foreground p-3 text-sm">
              {summary.map((item) => (
                <div key={item.label}>
                  <dt className="text-xs text-gray">{item.label}</dt>
                  <dd className="mt-1 font-semibold text-dark">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>

            <section>
              <h4 className="mb-2 text-sm font-extrabold text-dark">
                Date sheet · {exam.dateSheet.length} subjects
              </h4>
              <ul
                role="list"
                className="divide-y divide-border overflow-hidden rounded-lg border border-border"
              >
                {exam.dateSheet.map((entry, index) => (
                  <li
                    key={`${entry.id}-${index}`}
                    className="flex items-start justify-between gap-3 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-dark">
                        {entry.subject}
                      </p>
                      <p className="mt-0.5 text-xs text-gray">
                        {dayjs(entry.date).format(DISPLAY_DATE)} ·{" "}
                        {entry.startTime}
                      </p>
                    </div>
                    <div className="shrink-0 text-right text-xs text-gray">
                      <p>
                        Total{" "}
                        <span className="font-semibold text-dark">
                          {entry.totalMarks}
                        </span>
                      </p>
                      <p className="mt-0.5">Passing {entry.passingMarks}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4 className="mb-2 text-sm font-extrabold text-dark">
                Grading
              </h4>
              <dl className="grid grid-cols-2 gap-3 rounded-lg bg-foreground p-3 text-sm">
                {grading.map((item) => (
                  <div key={item.label}>
                    <dt className="text-xs text-gray">{item.label}</dt>
                    <dd className="mt-1 font-semibold text-dark">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        )}
      </div>

      <div className="mt-3 flex shrink-0 flex-col gap-2 border-t border-border pt-3">
        {canEdit && (
          <Button fullWidth onClick={onEnterMarks}>
            Enter marks
          </Button>
        )}
        <div className="flex items-center gap-2">
          {canDelete && (
            <IconButton variant="danger" label="Delete exam" onClick={onDelete}>
              <LuTrash2 size={18} aria-hidden="true" />
            </IconButton>
          )}
          <Button fullWidth variant="secondary" onClick={onClose}>
            Close
          </Button>
          {canEdit && (
            <Button fullWidth variant="secondary" onClick={onEdit}>
              Edit exam
            </Button>
          )}
        </div>
      </div>
    </MobileSheet>
  );
}
