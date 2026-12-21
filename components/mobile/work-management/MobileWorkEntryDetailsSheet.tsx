"use client";

import { LuTrash2 } from "react-icons/lu";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import IconButton from "@/components/mobile/ui/MobileIconButton";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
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

type MobileWorkEntryDetailsSheetProps = {
  open: boolean;
  entry: WorkEntryDto | null;
  canEdit?: boolean;
  canDelete?: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export default function MobileWorkEntryDetailsSheet({
  open,
  entry,
  canEdit = false,
  canDelete = false,
  onClose,
  onEdit,
  onDelete,
}: MobileWorkEntryDetailsSheetProps) {
  const canManage = Boolean(entry?.canManage);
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

  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title="Work entry details"
      closeLabel="Close work entry details"
    >
      <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4">
        {entry && (
          <div className="flex flex-col gap-4">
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
                  <dd className="mt-1 font-semibold text-dark">
                    {item.value}
                  </dd>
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
      </div>

      <div className="mt-3 flex shrink-0 items-center gap-2 border-t border-border pt-3">
        {canDelete && canManage && (
          <IconButton
            variant="danger"
            label="Delete entry"
            onClick={onDelete}
          >
            <LuTrash2 size={18} aria-hidden="true" />
          </IconButton>
        )}
        <Button fullWidth variant="secondary" onClick={onClose}>
          Close
        </Button>
        {canEdit && canManage && (
          <Button fullWidth onClick={onEdit}>
            Edit entry
          </Button>
        )}
      </div>
    </MobileSheet>
  );
}
