"use client";

import { Tabs as AntTabs } from "antd";
import type { TabsProps } from "@/types/tabs";

export default function Tabs({ items, activeKey, onChange, scrollable = false }: TabsProps) {
  return (
    <AntTabs
      activeKey={activeKey}
      onChange={onChange}
      items={items}
      className={scrollable ? "flex h-full min-h-0 flex-col overflow-hidden [&_.ant-tabs-body-holder]:flex [&_.ant-tabs-body-holder]:min-h-0 [&_.ant-tabs-body-holder]:flex-col [&_.ant-tabs-body-holder]:overflow-hidden" : undefined}
      classNames={scrollable ? {
        body: "flex h-full min-h-0 flex-1 flex-col",
        content: "flex h-full min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain",
      } : undefined}
    />
  );
}
