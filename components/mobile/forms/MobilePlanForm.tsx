"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import { isAxiosError } from "axios";
import { LuCheck, LuChevronDown, LuSearch } from "react-icons/lu";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Switch from "@/components/ui/Switch";
import TextArea from "@/components/ui/TextArea";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import {
  billingCycleDurationLabels,
  billingCycleOptions,
} from "@/constants/plans";
import {
  usePlansControllerCreate,
  usePlansControllerFindOne,
  usePlansControllerModuleCatalog,
  usePlansControllerUpdate,
} from "@/app/api/endpoints";
import type {
  CreatePlanDto,
  ModuleCatalogItemDto,
  UpdatePlanDto,
} from "@/app/api/schemas";

type MobilePlanFormProps = {
  open: boolean;
  planId?: string | null;
  onClose: () => void;
  onSaved: (message: string) => void;
};

type PlanFormValues = {
  name: string;
  description?: string;
  price?: string;
  billingCycle: string;
  trialDays?: string;
  isActive: boolean;
  isPublic: boolean;
};

type ModuleGroup = {
  name: string;
  modules: ModuleCatalogItemDto[];
};

const amountRules = [
  {
    pattern: /^\d+(\.\d{1,2})?$/,
    message: "Enter a valid amount.",
  },
];

const wholeNumberRules = [
  {
    pattern: /^\d+$/,
    message: "Enter a whole number.",
  },
];

function groupModules(modules: ModuleCatalogItemDto[]): ModuleGroup[] {
  const groups = new Map<string, ModuleCatalogItemDto[]>();

  for (const module of modules) {
    const items = groups.get(module.group) ?? [];
    items.push(module);
    groups.set(module.group, items);
  }

  return Array.from(groups, ([name, items]) => ({ name, modules: items }));
}

export default function MobilePlanForm({
  open,
  planId,
  onClose,
  onSaved,
}: MobilePlanFormProps) {
  const [form] = Form.useForm<PlanFormValues>();
  const [moduleKeys, setModuleKeys] = useState<string[]>([]);
  const [moduleSearch, setModuleSearch] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const [showModuleValidation, setShowModuleValidation] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEditing = Boolean(planId);
  const billingCycle =
    Form.useWatch("billingCycle", form) ?? "MONTHLY";
  const isActive = Form.useWatch("isActive", form) ?? true;
  const isPublic = Form.useWatch("isPublic", form) ?? true;

  const {
    data: detail,
    isLoading: isDetailLoading,
    isError: detailIsError,
    refetch: refetchDetail,
  } = usePlansControllerFindOne(planId ?? "", {
    query: { enabled: open && isEditing, refetchOnMount: "always" },
  });
  const {
    data: catalogResponse,
    isLoading: isLoadingModules,
    error: modulesError,
    refetch: refetchModules,
  } = usePlansControllerModuleCatalog({
    query: { enabled: open },
  });
  const { mutateAsync: createPlan, isPending: isCreating } =
    usePlansControllerCreate();
  const { mutateAsync: updatePlan, isPending: isUpdating } =
    usePlansControllerUpdate();
  const isPending = isCreating || isUpdating;

  const plan = detail?.data;
  const modules = catalogResponse?.data ?? [];

  const term = moduleSearch.trim().toLowerCase();
  const groups = groupModules(modules)
    .map((group) => ({
      ...group,
      modules: group.modules.filter(
        (module) =>
          module.name.toLowerCase().includes(term) ||
          module.key.toLowerCase().includes(term),
      ),
    }))
    .filter((group) => group.modules.length > 0);
  const visibleKeys = groups.flatMap((group) =>
    group.modules.map((module) => module.key),
  );
  const allVisibleSelected =
    visibleKeys.length > 0 &&
    visibleKeys.every((key) => moduleKeys.includes(key));
  const selectedCount = modules.filter((module) =>
    moduleKeys.includes(module.key),
  ).length;

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    setShowModuleValidation(false);
    setModuleSearch("");
    setExpandedGroups([]);
    setModuleKeys([]);
    form.resetFields();
  }, [open, planId, form]);

  useEffect(() => {
    if (!open || !plan) return;
    form.setFieldsValue({
      name: plan.name,
      description: plan.description ?? "",
      price: String(plan.price),
      billingCycle: plan.billingCycle,
      trialDays: String(plan.trialDays),
      isActive: plan.isActive,
      isPublic: plan.isPublic,
    });
    setModuleKeys(plan.moduleKeys);
  }, [open, plan, form]);

  function handleClose() {
    if (isPending) return;
    onClose();
  }

  function setKeysSelection(keys: string[], selected: boolean) {
    if (selected) {
      const missingKeys = keys.filter((key) => !moduleKeys.includes(key));
      if (missingKeys.length > 0) {
        setModuleKeys([...moduleKeys, ...missingKeys]);
      }
      return;
    }

    const keysToRemove = new Set(keys);
    setModuleKeys(moduleKeys.filter((key) => !keysToRemove.has(key)));
  }

  function toggleModule(key: string) {
    setModuleKeys(
      moduleKeys.includes(key)
        ? moduleKeys.filter((moduleKey) => moduleKey !== key)
        : [...moduleKeys, key],
    );
  }

  function toggleGroup(name: string, isOpen: boolean) {
    if (term.length > 0) return;

    if (!isOpen) {
      setExpandedGroups((current) =>
        current.filter((groupName) => groupName !== name),
      );
      return;
    }

    setExpandedGroups((current) =>
      current.includes(name) ? current : [...current, name],
    );
  }

  async function handleSubmit(values: PlanFormValues) {
    if (isPending) return;

    if (moduleKeys.length === 0) {
      setShowModuleValidation(true);
      return;
    }

    setShowModuleValidation(false);
    setSubmitError(null);

    const data: CreatePlanDto = {
      name: values.name.trim(),
      description: values.description?.trim() || undefined,
      price: values.price ? Number(values.price) : 0,
      billingCycle: values.billingCycle as CreatePlanDto["billingCycle"],
      trialDays: values.trialDays ? Number(values.trialDays) : 0,
      isActive: values.isActive,
      isPublic: values.isPublic,
      moduleKeys,
    };

    try {
      if (isEditing && planId) {
        await updatePlan({ id: planId, data: data as UpdatePlanDto });
        onSaved("Plan updated successfully.");
      } else {
        await createPlan({ data });
        onSaved("Plan added successfully.");
      }
    } catch (error) {
      const message = isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)?.message
        : undefined;

      if (isAxiosError(error) && error.response?.status === 409) {
        form.setFields([
          {
            name: "name",
            errors: [message ?? "A plan with this name already exists."],
          },
        ]);
        setSubmitError(message ?? "A plan with this name already exists.");
        return;
      }

      setSubmitError(
        message ?? `Unable to ${isEditing ? "update" : "add"} plan.`,
      );
    }
  }

  const showForm =
    !isEditing || (!isDetailLoading && !detailIsError && Boolean(plan));

  return (
    <MobileSheet
      open={open}
      onClose={handleClose}
      title={isEditing ? "Edit plan" : "Add plan"}
      forceRender
    >
      <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4">
        {isEditing && isDetailLoading ? (
          <div className="flex flex-col gap-3" aria-hidden="true">
            <div className="h-16 animate-pulse rounded bg-foreground" />
            <div className="h-16 animate-pulse rounded bg-foreground" />
          </div>
        ) : isEditing && detailIsError ? (
          <div className="flex items-center justify-between gap-3 rounded-md bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">
            <span>Unable to load this plan.</span>
            <Button variant="link" onClick={() => void refetchDetail()}>
              Retry
            </Button>
          </div>
        ) : showForm ? (
          <Form
            form={form}
            layout="vertical"
            initialValues={{
              name: "",
              description: "",
              price: "",
              billingCycle: "MONTHLY",
              trialDays: "0",
              isActive: true,
              isPublic: true,
            }}
            requiredMark={false}
            onFinish={(values) => void handleSubmit(values)}
            onValuesChange={() => setSubmitError(null)}
            className="flex flex-col gap-4 [&_.ant-form-item]:mb-0"
          >
            <Input
              name="name"
              label="Plan name"
              placeholder="e.g. Fee Management Only"
              isRequird
              rules={[
                { whitespace: true, message: "Enter a plan name." },
                {
                  max: 100,
                  message: "Plan name must be 100 characters or less.",
                },
              ]}
            />
            <Input
              name="price"
              label="Price (Rs.)"
              type="number"
              placeholder="e.g. 5000"
              rules={amountRules}
            />
            <div>
              <Select
                name="billingCycle"
                label="Billing cycle"
                placeholder="Select billing cycle"
                options={billingCycleOptions}
                isRequird
              />
              <p className="mt-1 text-xs text-gray">
                Plan length:{" "}
                {billingCycleDurationLabels[billingCycle] ?? "—"}
              </p>
            </div>
            <Input
              name="trialDays"
              label="Trial days"
              type="number"
              placeholder="e.g. 14"
              rules={wholeNumberRules}
            />
            <TextArea
              name="description"
              label="Description"
              rows={2}
              placeholder="Describe what this plan includes"
              rules={[
                {
                  max: 500,
                  message: "Description must be 500 characters or less.",
                },
              ]}
            />

            <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
              <span className="text-sm font-semibold text-dark">
                Active plan
              </span>
              <Switch
                checked={isActive}
                ariaLabel="Active plan"
                disabled={isPending}
                onChange={(checked) => form.setFieldValue("isActive", checked)}
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
              <span className="text-sm font-semibold text-dark">
                Available for schools
              </span>
              <Switch
                checked={isPublic}
                ariaLabel="Available for schools"
                disabled={isPending}
                onChange={(checked) => form.setFieldValue("isPublic", checked)}
              />
            </div>

            <section className="flex flex-col gap-3">
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-dark">
                    Included modules
                  </h3>
                  {modules.length > 0 && (
                    <p className="text-xs text-gray">
                      {selectedCount} of {modules.length} selected
                    </p>
                  )}
                </div>
                {visibleKeys.length > 0 && (
                  <Button
                    variant="link"
                    className="shrink-0 text-xs!"
                    disabled={isPending}
                    onClick={() =>
                      setKeysSelection(visibleKeys, !allVisibleSelected)
                    }
                  >
                    {allVisibleSelected ? "Clear all" : "Select all"}
                  </Button>
                )}
              </div>

              <Input
                name="moduleSearch"
                placeholder="Search modules…"
                allowClear
                prefix={<LuSearch size={16} aria-hidden="true" />}
                onChange={(event) => setModuleSearch(event.target.value)}
              />

              {showModuleValidation && moduleKeys.length === 0 && (
                <p role="alert" className="text-sm font-semibold text-danger">
                  Select at least one module for this plan.
                </p>
              )}

              {Boolean(modulesError) && (
                <div className="flex items-center justify-between gap-3 rounded-md bg-danger/10 px-3 py-2 text-xs font-semibold text-danger">
                  <span>Unable to load modules.</span>
                  <Button variant="link" onClick={() => void refetchModules()}>
                    Retry
                  </Button>
                </div>
              )}

              {isLoadingModules ? (
                <div className="flex flex-col gap-2" aria-hidden="true">
                  <div className="h-11 animate-pulse rounded-xl bg-foreground" />
                  <div className="h-11 animate-pulse rounded-xl bg-foreground" />
                  <div className="h-11 animate-pulse rounded-xl bg-foreground" />
                </div>
              ) : groups.length === 0 ? (
                <p className="text-sm text-gray">
                  No modules match your search.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {groups.map((group) => {
                    const groupKeys = group.modules.map(
                      (module) => module.key,
                    );
                    const selectedInGroup = groupKeys.filter((key) =>
                      moduleKeys.includes(key),
                    ).length;
                    const allGroupSelected =
                      groupKeys.length > 0 &&
                      selectedInGroup === groupKeys.length;

                    return (
                      <details
                        key={group.name}
                        open={
                          term.length > 0 ||
                          expandedGroups.includes(group.name)
                        }
                        onToggle={(event) =>
                          toggleGroup(group.name, event.currentTarget.open)
                        }
                        className="group overflow-hidden rounded-xl border border-border bg-background"
                      >
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3 [&::-webkit-details-marker]:hidden">
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-sm font-bold text-dark">
                              {group.name}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                selectedInGroup > 0
                                  ? "bg-primary/10 text-primary"
                                  : "bg-foreground text-gray"
                              }`}
                            >
                              {selectedInGroup}/{groupKeys.length}
                            </span>
                          </span>
                          <LuChevronDown
                            size={16}
                            aria-hidden="true"
                            className="shrink-0 text-gray transition-transform group-open:rotate-180"
                          />
                        </summary>

                        <div className="border-t border-border p-1.5">
                          <button
                            type="button"
                            disabled={isPending}
                            aria-pressed={allGroupSelected}
                            onClick={() =>
                              setKeysSelection(groupKeys, !allGroupSelected)
                            }
                            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-xs font-semibold text-gray active:bg-foreground disabled:opacity-50"
                          >
                            <span
                              aria-hidden="true"
                              className={`flex size-5 shrink-0 items-center justify-center rounded-md border text-white ${
                                allGroupSelected
                                  ? "border-primary bg-primary"
                                  : "border-border bg-background"
                              }`}
                            >
                              {allGroupSelected && (
                                <LuCheck size={13} strokeWidth={3} />
                              )}
                            </span>
                            Select all in {group.name}
                          </button>

                          <ul>
                            {group.modules.map((module) => {
                              const enabled = moduleKeys.includes(module.key);

                              return (
                                <li key={module.key}>
                                  <button
                                    type="button"
                                    disabled={isPending}
                                    aria-pressed={enabled}
                                    onClick={() => toggleModule(module.key)}
                                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2.5 text-left active:bg-foreground disabled:opacity-50"
                                  >
                                    <span
                                      aria-hidden="true"
                                      className={`flex size-5 shrink-0 items-center justify-center rounded-md border text-white ${
                                        enabled
                                          ? "border-primary bg-primary"
                                          : "border-border bg-background"
                                      }`}
                                    >
                                      {enabled && (
                                        <LuCheck size={13} strokeWidth={3} />
                                      )}
                                    </span>
                                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-dark">
                                      {module.name}
                                    </span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </details>
                    );
                  })}
                </div>
              )}
            </section>

            {submitError && (
              <p role="alert" className="text-sm font-semibold text-danger">
                {submitError}
              </p>
            )}
          </Form>
        ) : null}
      </div>

      <div className="mt-4 flex gap-2">
        <Button
          fullWidth
          variant="secondary"
          disabled={isPending}
          onClick={handleClose}
        >
          Cancel
        </Button>
        <Button
          fullWidth
          loading={isPending}
          disabled={isEditing && (!plan || isDetailLoading || detailIsError)}
          onClick={() => form.submit()}
        >
          {isEditing ? "Save plan" : "Add plan"}
        </Button>
      </div>
    </MobileSheet>
  );
}
