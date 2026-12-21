"use client";

import { useState } from "react";
import { LuChevronDown, LuSearch } from "react-icons/lu";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Loader from "@/components/ui/Loader";
import Switch from "@/components/ui/Switch";
import type { ModuleCatalogItemDto } from "@/app/api/schemas";

type PlanModulesSectionProps = {
  modules: ModuleCatalogItemDto[];
  moduleKeys: string[];
  onModuleKeysChange: (keys: string[]) => void;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  disabled?: boolean;
  showValidation?: boolean;
};

function groupModules(modules: ModuleCatalogItemDto[]) {
  const groups = new Map<string, ModuleCatalogItemDto[]>();

  for (const module of modules) {
    const items = groups.get(module.group) ?? [];
    items.push(module);
    groups.set(module.group, items);
  }

  return Array.from(groups, ([name, items]) => ({ name, modules: items }));
}

export default function PlanModulesSection({
  modules,
  moduleKeys,
  onModuleKeysChange,
  isLoading,
  error,
  onRetry,
  disabled,
  showValidation,
}: PlanModulesSectionProps) {
  const [search, setSearch] = useState("");

  const term = search.trim().toLowerCase();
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
  const selectedVisibleCount = visibleKeys.filter((key) =>
    moduleKeys.includes(key),
  ).length;
  const allVisibleSelected =
    visibleKeys.length > 0 && selectedVisibleCount === visibleKeys.length;

  function setKeysSelection(keys: string[], selected: boolean) {
    if (selected) {
      const missingKeys = keys.filter((key) => !moduleKeys.includes(key));
      if (missingKeys.length > 0) {
        onModuleKeysChange([...moduleKeys, ...missingKeys]);
      }
      return;
    }

    const keysToRemove = new Set(keys);
    onModuleKeysChange(moduleKeys.filter((key) => !keysToRemove.has(key)));
  }

  function toggleModule(key: string) {
    onModuleKeysChange(
      moduleKeys.includes(key)
        ? moduleKeys.filter((moduleKey) => moduleKey !== key)
        : [...moduleKeys, key],
    );
  }

  return (
    <section
      className="flex flex-col gap-4"
      aria-labelledby="plan-modules-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="plan-modules-title" className="text-lg font-extrabold text-dark">
          Included modules
        </h2>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Switch
            checked={allVisibleSelected}
            label="Select all modules"
            disabled={disabled || visibleKeys.length === 0}
            onChange={(checked) => setKeysSelection(visibleKeys, checked)}
          />
          <div className="relative flex items-center">
            <LuSearch className="absolute z-30 left-3 top-1/2 -translate-y-1/2 text-gray" />
            <Input
              name="module-search"
              placeholder="Search modules…"
              className="w-48 pl-9!"
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {Boolean(error) && (
        <div>
          <Alert
            type="error"
            role="alert"
            message="Unable to load modules."
          />
          <Button variant="link" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}

      {showValidation && moduleKeys.length === 0 && (
        <p role="alert" className="text-sm font-semibold text-danger">
          Select at least one module for this plan.
        </p>
      )}

      {isLoading ? (
        <Loader tip="Loading modules..." fullscreen={false} size="small" />
      ) : (
        groups.map((group) => {
          const groupKeys = group.modules.map((module) => module.key);
          const selectedGroupCount = groupKeys.filter((key) =>
            moduleKeys.includes(key),
          ).length;
          const allGroupSelected =
            groupKeys.length > 0 && selectedGroupCount === groupKeys.length;

          return (
            <details
              key={group.name}
              open={search.length > 0}
              className="group overflow-hidden rounded-lg border border-border bg-background"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-base font-extrabold text-dark focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                {group.name}
                <LuChevronDown
                  className="transition-transform group-open:rotate-180"
                  size={18}
                  aria-hidden="true"
                />
              </summary>
              <div className="border-t border-border px-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3">
                  <span className="text-sm font-semibold text-gray">
                    All {group.name.toLowerCase()} modules
                  </span>
                  <Switch
                    checked={allGroupSelected}
                    label="Select all"
                    disabled={disabled || groupKeys.length === 0}
                    onChange={(checked) =>
                      setKeysSelection(groupKeys, checked)
                    }
                  />
                </div>
                <div
                  className="flex flex-wrap gap-2 py-4"
                  role="group"
                  aria-label={`${group.name} modules`}
                >
                  {group.modules.map((module) => {
                    const enabled = moduleKeys.includes(module.key);
                    return (
                      <Button
                        key={module.key}
                        variant={enabled ? "primary" : "secondary"}
                        className="h-8! rounded-full! px-3! text-xs!"
                        ariaPressed={enabled}
                        disabled={disabled}
                        onClick={() => toggleModule(module.key)}
                      >
                        {module.name}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </details>
          );
        })
      )}
    </section>
  );
}