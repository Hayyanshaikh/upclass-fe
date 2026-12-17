"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { TableColumnsType } from "antd";
import type { Dayjs } from "dayjs";
import {
  LuEye,
  LuPencil,
  LuPlus,
  LuTrash2,
} from "react-icons/lu";
import ActionButtons from "@/components/shared/ActionButtons";
import DeleteDialog from "@/components/shared/DeleteDialog";
import ErrorDialog from "@/components/shared/ErrorDialog";
import SuccessDialog from "@/components/shared/SuccessDialog";
import StatusBadge from "@/components/ui/StatusBadge";
import Table from "@/components/ui/Table";
import TagList from "@/components/ui/TagList";
import WorkEntryDetailsDialog from "@/components/work-management/WorkEntryDetailsDialog";
import { useClassDropdown } from "@/hooks/useClassDropdown";
import { useClassSectionDropdown } from "@/hooks/useClassSectionDropdown";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useTable } from "@/hooks/useTable";
import { useWorkSubjectOptions } from "@/hooks/useWorkSubjectOptions";
import {
  useWorkManagementControllerFindAll,
  useWorkManagementControllerRemove,
} from "@/app/api/endpoints";
import type { WorkEntryDto } from "@/app/api/schemas";
import {
  formatWorkDate,
  getWorkEntryErrorMessage,
  getWorkEntryTitle,
  getWorkTabByType,
  workEntryStatusLabels,
  workEntryStatusOptions,
  workEntryStatusVariants,
  workEntryTypeLabels,
  type WorkEntryStatusValue,
  type WorkEntryTypeValue,
} from "@/lib/api/work-management";
import type { FilterField, TableAction } from "@/types/table-toolbar";

const PAGE_SIZE = 10;

type WorkEntryFilters = {
  classId?: string;
  classSectionId?: string;
  subjectId?: string;
  status?: WorkEntryStatusValue;
  date?: Dayjs | null;
};

type WorkEntriesPanelProps = {
  type: WorkEntryTypeValue;
};

export default function WorkEntriesPanel({ type }: WorkEntriesPanelProps) {
  const router = useRouter();
  const { canView, canCreate, canEdit, canDelete } =
    useRolePermission("work_management");
  const typeLabel = workEntryTypeLabels[type];

  const {
    page,
    pageSize,
    offset,
    search,
    filters,
    setPage,
    setSearch,
    setFilters,
  } = useTable<WorkEntryFilters>({ pageSize: PAGE_SIZE });

  const [detailsEntry, setDetailsEntry] = useState<WorkEntryDto | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<WorkEntryDto | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { options: classOptions, isLoading: classesLoading } =
    useClassDropdown();
  const { options: sectionOptions, isLoading: sectionsLoading } =
    useClassSectionDropdown(filters.classId);
  const { options: subjectOptions, isLoading: subjectsLoading } =
    useWorkSubjectOptions();

  const dateFilter = filters.date?.format("YYYY-MM-DD");

  const { data: response, isFetching, error, refetch } =
    useWorkManagementControllerFindAll({
      type,
      limit: pageSize,
      offset,
      searchKey: search || undefined,
      classId: filters.classId,
      classSectionId: filters.classSectionId,
      subjectId: filters.subjectId,
      status: filters.status,
      dateFrom: dateFilter,
      dateTo: dateFilter,
    });
  const { mutateAsync: removeEntry } = useWorkManagementControllerRemove();

  const rows = response?.data ?? [];
  const total = response?.total ?? 0;

  function openCreate() {
    router.push(`/work-management/add?type=${type}`);
  }

  function openEdit(entry: WorkEntryDto) {
    router.push(`/work-management/edit/${entry.id}`);
  }

  async function handleDelete() {
    if (!entryToDelete || deleting) return;
    setDeleting(true);
    try {
      await removeEntry({ id: entryToDelete.id });
      setEntryToDelete(null);
      await refetch();
      setSuccessMessage(`${typeLabel} deleted successfully.`);
    } catch (caught) {
      setEntryToDelete(null);
      setErrorMessage(
        getWorkEntryErrorMessage(
          caught,
          `Unable to delete ${typeLabel.toLowerCase()}.`,
        ),
      );
    } finally {
      setDeleting(false);
    }
  }

  function handleFilterValuesChange(changes: Partial<WorkEntryFilters>) {
    const next: Partial<WorkEntryFilters> = { ...changes };
    if ("classId" in changes) next.classSectionId = undefined;
    setFilters(next);
  }

  const filterFields: FilterField[] = [
    {
      type: "date",
      name: "date",
      label: "Date",
    },
    {
      name: "classId",
      label: "Class",
      placeholder: "All classes",
      options: classOptions,
    },
    {
      name: "classSectionId",
      label: "Section",
      placeholder: filters.classId ? "All sections" : "Select class first",
      options: sectionOptions,
    },
    {
      name: "subjectId",
      label: "Subject",
      placeholder: "All subjects",
      options: subjectOptions,
    },
    {
      name: "status",
      label: "Status",
      placeholder: "Any status",
      options: workEntryStatusOptions,
    },
  ];

  const columns: TableColumnsType<WorkEntryDto> = [
    {
      title: "Work",
      key: "work",
      width: 280,
      render: (_, entry) => {
        const primary = entry.subjects?.[0];
        const extraCount = Math.max(0, (entry.subjects?.length ?? 0) - 1);
        return (
          <div className="min-w-0">
            <p className="font-bold text-dark">
              {getWorkEntryTitle(entry.subjects)}
            </p>
            <p className="mt-0.5 line-clamp-1 text-sm text-gray">
              {primary?.description?.trim() || "No description"}
            </p>
            {extraCount > 0 && (
              <p className="mt-0.5 text-xs font-medium text-gray">
                +{extraCount} more subject{extraCount > 1 ? "s" : ""}
              </p>
            )}
          </div>
        );
      },
    },
    {
      title: "Class",
      key: "class",
      width: 130,
      render: (_, entry) => (
        <div>
          <p className="font-semibold text-dark">{entry.class?.name ?? "—"}</p>
          <p className="text-sm text-gray">
            {entry.classSection?.name ?? "—"}
          </p>
        </div>
      ),
    },
    {
      title: "Subjects",
      key: "subjects",
      width: 170,
      render: (_, entry) => {
        const subjectNames = (entry.subjects ?? [])
          .map((subject) => subject.subjectName)
          .filter((name): name is string => Boolean(name));
        return subjectNames.length ? (
          <TagList tags={subjectNames} showTags={1} />
        ) : (
          <StatusBadge variant="neutral">General</StatusBadge>
        );
      },
    },
    {
      title: "Date",
      key: "date",
      width: 140,
      render: (_, entry) => (
        <div>
          <p className="font-medium text-dark">{formatWorkDate(entry.date)}</p>
          {entry.dueDate && (
            <p className="text-xs text-gray">
              Due {formatWorkDate(entry.dueDate)}
            </p>
          )}
        </div>
      ),
    },
    {
      title: "Status",
      key: "status",
      width: 110,
      render: (_, entry) => (
        <StatusBadge variant={workEntryStatusVariants[entry.status]}>
          {workEntryStatusLabels[entry.status]}
        </StatusBadge>
      ),
    },
  ];

  if (canView || canEdit || canDelete) {
    columns.push({
      title: "Actions",
      key: "actions",
      width: 130,
      render: (_, entry) => (
        <ActionButtons
          actions={[
            ...(canView
              ? [
                  {
                    label: "View entry",
                    icon: LuEye,
                    onClick: () => setDetailsEntry(entry),
                  },
                ]
              : []),
            ...(canEdit && entry.canManage
              ? [
                  {
                    label: "Edit entry",
                    icon: LuPencil,
                    onClick: () => openEdit(entry),
                  },
                ]
              : []),
            ...(canDelete && entry.canManage
              ? [
                  {
                    label: "Delete entry",
                    icon: LuTrash2,
                    danger: true,
                    onClick: () => setEntryToDelete(entry),
                  },
                ]
              : []),
          ]}
        />
      ),
    });
  }

  const toolbarActions: TableAction[] = canCreate
    ? [
        {
          label: `Add ${typeLabel.toLowerCase()}`,
          icon: <LuPlus size={18} aria-hidden="true" />,
          onClick: openCreate,
        },
      ]
    : [];

  const beforeTable = Boolean(error) ? (
    <div
      role="alert"
      className="flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
    >
      <span>Unable to load {typeLabel.toLowerCase()} entries.</span>
      <button
        type="button"
        className="font-bold underline"
        onClick={() => void refetch()}
      >
        Retry
      </button>
    </div>
  ) : undefined;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Table
        columns={columns}
        data={rows}
        total={total}
        current={page}
        pageSize={pageSize}
        onPageChange={setPage}
        loading={isFetching}
        search={{
          placeholder: "Search subject, title or chapter",
          onChange: setSearch,
        }}
        searchValue={search}
        filterFields={filterFields}
        filterValues={filters}
        onFilterValuesChange={handleFilterValuesChange}
        actions={toolbarActions}
        beforeTable={beforeTable}
      />

      {detailsEntry && (
        <WorkEntryDetailsDialog
          open={detailsEntry !== null}
          entry={detailsEntry}
          canEdit={canEdit}
          onClose={() => setDetailsEntry(null)}
          onEdit={() => {
            const entry = detailsEntry;
            setDetailsEntry(null);
            if (entry) openEdit(entry);
          }}
        />
      )}

      {entryToDelete && (
        <DeleteDialog
          open={entryToDelete !== null}
          title={`Delete ${typeLabel.toLowerCase()}?`}
          message={`"${getWorkEntryTitle(entryToDelete.subjects)}" will be removed from ${
            entryToDelete.class?.name ?? "the class"
          }${
            entryToDelete.classSection?.name
              ? ` (${entryToDelete.classSection.name})`
              : ""
          }. This cannot be undone.`}
          okText="Delete"
          onClose={() => setEntryToDelete(null)}
          onConfirm={() => void handleDelete()}
          confirmLoading={deleting}
        />
      )}

      <SuccessDialog
        open={successMessage !== null}
        message={successMessage ?? ""}
        onClose={() => setSuccessMessage(null)}
      />
      <ErrorDialog
        open={errorMessage !== null}
        message={errorMessage ?? ""}
        onClose={() => setErrorMessage(null)}
      />
    </div>
  );
}
