"use client";

import { Form } from "antd";
import { LuBell } from "react-icons/lu";
import SectionTitle from "@/components/settings/SectionTitle";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import SectionCard from "@/components/ui/SectionCard";
import { useNotificationsSettings } from "@/hooks/useNotificationsSettings";
import type { SettingsTabProps } from "@/types/settings";

function ToggleRow({ name, label }: { name: string; label: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-sm border border-border px-4 py-3 text-sm font-semibold text-dark">
      <span>{label}</span>
      <Checkbox name={name} label="" ariaLabel={label} />
    </div>
  );
}

export default function NotificationsTab({
  registerTab,
  schoolId,
  onSave,
  isSaving,
}: SettingsTabProps) {
  const [form] = Form.useForm();
  useNotificationsSettings({ form, registerTab, schoolId });

  return (
    <Form form={form} layout="vertical">
      <SectionCard className="h-auto! min-h-full">
        <SectionTitle icon={LuBell}>Notifications</SectionTitle>

        <p className="mb-2 text-xs font-bold tracking-wide text-gray uppercase">
          Channels
        </p>
        <div className="space-y-2">
          <ToggleRow name="pushEnabled" label="Push notifications" />
          <ToggleRow name="emailEnabled" label="Email notifications" />
          <ToggleRow name="smsEnabled" label="SMS notifications" />
        </div>

        <p className="mt-5 mb-2 text-xs font-bold tracking-wide text-gray uppercase">
          Events
        </p>
        <div className="space-y-2">
          <ToggleRow name="leaveCreated" label="New leave requests" />
          <ToggleRow name="leaveDecision" label="Leave approvals & rejections" />
          <ToggleRow name="timetableChange" label="Timetable changes" />
          <ToggleRow name="attendanceReminder" label="Daily attendance reminders" />
          <ToggleRow name="autoAbsentDigest" label="Auto-absent summary" />
          <ToggleRow name="subscriptionExpiry" label="Subscription updates & expiry" />
          <ToggleRow name="academicTermReminder" label="Academic term reminders" />
          <ToggleRow name="feePayment" label="Fee payments received & deleted" />
          <ToggleRow name="feeStructureChange" label="Fee structure changes" />
          <ToggleRow name="feeDueReminder" label="Upcoming fee due reminders" />
          <ToggleRow name="feeOverdueDigest" label="Overdue fee digest" />
        </div>

        <div className="mt-6 flex justify-end">
          <Button variant="primary" loading={isSaving} onClick={onSave}>
            Save
          </Button>
        </div>
      </SectionCard>
    </Form>
  );
}
