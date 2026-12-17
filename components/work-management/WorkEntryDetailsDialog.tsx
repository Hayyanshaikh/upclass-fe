"use client";

import Dialog from "@/components/ui/Dialog";
import StatusBadge from "@/components/ui/StatusBadge";
import WorkEntrySubjectDetails from "@/components/work-management/WorkEntrySubjectDetails";
import type { WorkEntryDto } from "@/app/api/schemas";
import {
  formatWorkDate,
  formatWorkSubjects,
  formatWorkTeacherName,
  getWorkEntryTitle,
  workEntryStatusLabels,
  workEntryStatusVariants,
  workEntryTypeLabels,
  workEntryTypeVariants,
} from "@/lib/api/work-management";

type WorkEntryDetailsDialogProps = {
  open: boolean;
  entry: WorkEntryDto | null;
  canEdit?: boolean;
  onClose: () => void;
  onEdit?: () => void;
};

export default function WorkEntryDetailsDialog({
  open,
  entry,
  canEdit = false,
  onClose,
  onEdit,
}: WorkEntryDetailsDialogProps) {
  const details = entry
    ? [
        { label: "Date", value: formatWorkDate(entry.date) },
        ...(entry.dueDate
          ? [{ label: "Due date", value: formatWorkDate(entry.dueDate) }]
          : []),
        { label: "Class", value: entry.class?.name ?? "—" },
        { label: "Section", value: entry.classSection?.name ?? "—" },
        { label: "Subjects", value: formatWorkSubjects(entry.subjects) },
        { label: "Teacher", value: formatWorkTeacherName(entry.teacher) },
        { label: "Added by", value: entry.createdByUser?.name ?? "—" },
      ]
    : [];
  const subjects = entry?.subjects ?? [];
  const canManage = Boolean(entry?.canManage);

  return (
    <Dialog
      open={open}
      width={640}
      title={
        <span className="text-lg font-extrabold text-dark">
          Work entry details
        </span>
      }
      onClose={onClose}
      onConfirm={() => onEdit?.()}
      okText="Edit"
      cancelText="Close"
      showPrimaryBtn={canEdit && canManage && Boolean(onEdit)}
    >
      {entry && (
        <div className="flex max-h-[65vh] flex-col gap-4 overflow-y-auto pr-1">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-dark">
                {getWorkEntryTitle(entry.subjects)}
              </h3>
              <StatusBadge variant={workEntryTypeVariants[entry.type]}>
                {workEntryTypeLabels[entry.type]}
              </StatusBadge>
              <StatusBadge variant={workEntryStatusVariants[entry.status]}>
                {workEntryStatusLabels[entry.status]}
              </StatusBadge>
            </div>
            {canManage && (
              <p className="mt-1 text-xs text-gray">
                You can edit or delete this entry.
              </p>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-lg bg-foreground p-3 text-sm">
            {details.map((item) => (
              <div key={item.label}>
                <dt className="text-xs text-gray">{item.label}</dt>
                <dd className="mt-1 font-semibold text-dark">{item.value}</dd>
              </div>
            ))}
          </dl>

          {subjects.length > 0 && (
            <div className="flex flex-col gap-3">
              <h4 className="text-sm font-extrabold text-dark">
                Subject details
              </h4>
              {subjects.map((subject) => (
                <WorkEntrySubjectDetails key={subject.id} subject={subject} />
              ))}
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
