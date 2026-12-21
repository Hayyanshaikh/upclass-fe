"use client";

import { useState } from "react";
import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";
import type { TableColumnsType } from "antd";
import { LuPlus } from "react-icons/lu";
import ActionButtons from "@/components/shared/ActionButtons";
import DeleteDialog from "@/components/shared/DeleteDialog";
import ErrorDialog from "@/components/shared/ErrorDialog";
import PageHeader from "@/components/shared/PageHeader";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import Table from "@/components/ui/Table";
import { billingCycleLabels } from "@/constants/plans";
import { ROUTE_NAMES } from "@/constants/routes";
import { useTable } from "@/hooks/useTable";
import { useRolePermission } from "@/hooks/useRolePermission";
import {
  usePlansControllerFindAll,
  usePlansControllerRemove,
} from "@/app/api/endpoints";
import type {
  PlanDataDto,
  PlansControllerFindAllParams,
} from "@/app/api/schemas";
import type {
  FilterField,
  TableAction,
  TableSearch,
} from "@/types/table-toolbar";

export default function PlansPage() {
  const router = useRouter();
  const [planToDelete, setPlanToDelete] = useState<PlanDataDto | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleteErrorOpen, setIsDeleteErrorOpen] = useState(false);
  const { mutateAsync: removePlan, isPending: isDeleting } =
    usePlansControllerRemove();

  const { canCreate, canDelete, canEdit, showActions } =
    useRolePermission("plans");

  const {
    page,
    pageSize,
    offset,
    search,
    filters,
    setPage,
    setSearch,
    setFilters,
  } = useTable<{ status?: string }>({ pageSize: 10, debounceMs: 400 });

  const {
    data: response,
    isFetching,
    error,
    refetch,
  } = usePlansControllerFindAll({
    limit: pageSize,
    offset,
    searchKey: search,
    status: filters.status as PlansControllerFindAllParams["status"],
  });

  const plans = response?.data ?? [];
  const total = response?.total ?? 0;

  async function confirmDelete() {
    if (!planToDelete || isDeleting) return;

    setDeleteError(null);
    try {
      await removePlan({ id: planToDelete.id });
      setPlanToDelete(null);
      if (page > 1 && offset >= total - 1) {
        setPage(page - 1);
      } else {
        void refetch();
      }
    } catch (error) {
      const message = isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)?.message
        : undefined;
      setPlanToDelete(null);
      setDeleteError(message ?? "Unable to delete plan. Please try again.");
    }
  }

  const columns: TableColumnsType<PlanDataDto> = [
    {
      title: "Package",
      dataIndex: "name",
      render: (name: string) => (
        <p className="font-bold text-dark">{name}</p>
      ),
    },
    {
      title: "Price",
      dataIndex: "price",
      render: (price: number) => `Rs. ${price.toLocaleString("en-PK")}`,
    },
    {
      title: "Billing",
      dataIndex: "billingCycle",
      render: (cycle: string) => billingCycleLabels[cycle] ?? cycle,
    },
    {
      title: "Modules",
      dataIndex: "modules",
      render: (modules: PlanDataDto["modules"]) =>
        `${modules.length} ${modules.length === 1 ? "module" : "modules"}`,
    },
    {
      title: "Schools",
      dataIndex: "schoolsCount",
      render: (count: number) => count.toLocaleString(),
    },
    {
      title: "Status",
      dataIndex: "isActive",
      render: (isActive: boolean) => (
        <StatusBadge variant={isActive ? "success" : "neutral"}>
          {isActive ? "Active" : "Inactive"}
        </StatusBadge>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      hidden: !showActions,
      width: 160,
      render: (_, plan) => (
        <ActionButtons
          name={plan.name}
          showView={false}
          showEdit={canEdit}
          showDelete={canDelete}
          onEdit={() =>
            router.push(
              ROUTE_NAMES.editPlan.replace(":id", encodeURIComponent(plan.id)),
            )
          }
          onDelete={() => {
            setDeleteError(null);
            setIsDeleteErrorOpen(false);
            setPlanToDelete(plan);
          }}
          deleteDisabled={isDeleting}
        />
      ),
    },
  ];

  const filterFields: FilterField[] = [
    {
      name: "status",
      label: "Status",
      placeholder: "Any status",
      options: [
        { label: "Active", value: "active" },
        { label: "Inactive", value: "inactive" },
      ],
    },
  ];

  const tableSearch: TableSearch = {
    placeholder: "Search by plan name",
    onChange: setSearch,
  };

  const actions: TableAction[] = [
    {
      label: "Add plan",
      icon: <LuPlus size={18} aria-hidden="true" />,
      showButton: canCreate,
      onClick: () => router.push(ROUTE_NAMES.createPlan),
    },
  ];

  const beforeTable = error ? (
    <div
      role="alert"
      className="flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
    >
      <span>Unable to load plans.</span>
      <Button variant="link" onClick={() => void refetch()}>
        Retry
      </Button>
    </div>
  ) : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0">
        <PageHeader title="Plans" />
      </div>
      <Table
        columns={columns}
        data={plans}
        total={total}
        rowKey="id"
        pageSize={pageSize}
        current={page}
        onPageChange={setPage}
        loading={isFetching}
        beforeTable={beforeTable}
        search={tableSearch}
        filterFields={filterFields}
        filterValues={filters}
        onFilterValuesChange={setFilters}
        actions={actions}
        scrollX={900}
        className="min-h-0"
      />
      <DeleteDialog
        open={planToDelete !== null}
        title="Delete plan?"
        message={
          planToDelete
            ? `Remove ${planToDelete.name} from the plan list?`
            : "Remove this plan?"
        }
        description="Plans in use by schools or requests cannot be deleted."
        okText="Delete plan"
        confirmLoading={isDeleting}
        onClose={() => {
          if (!isDeleting) setPlanToDelete(null);
        }}
        onConfirm={() => void confirmDelete()}
        afterClose={() => {
          if (deleteError) setIsDeleteErrorOpen(true);
        }}
      />
      <ErrorDialog
        open={isDeleteErrorOpen}
        title="Unable to delete plan"
        message={deleteError ?? "Unable to delete plan. Please try again."}
        onClose={() => {
          setIsDeleteErrorOpen(false);
          setDeleteError(null);
        }}
      />
    </div>
  );
}