"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import PageHeader from "@/components/shared/PageHeader";
import WorkEntriesPanel from "@/components/work-management/WorkEntriesPanel";
import { getWorkTab, workTypeTabs } from "@/lib/api/work-management";

export default function WorkManagement() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTab = getWorkTab(searchParams.get("tab"));

  function changeTab(key: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", key);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const tabs = (
    <div
      role="tablist"
      aria-label="Work type"
      className="inline-flex items-center gap-1 rounded-full border border-border bg-background p-1"
    >
      {workTypeTabs.map((tab) => {
        const active = tab.key === activeTab.key;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            className={`rounded-full cursor-pointer px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              active
                ? "bg-primary text-background shadow-sm"
                : "text-gray hover:bg-foreground hover:text-dark"
            }`}
            onClick={() => changeTab(tab.key)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0">
        <PageHeader
          title="Work Management"
          subtitle={activeTab.description}
          actions={tabs}
        />
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        <WorkEntriesPanel key={activeTab.type} type={activeTab.type} />
      </div>
    </div>
  );
}
