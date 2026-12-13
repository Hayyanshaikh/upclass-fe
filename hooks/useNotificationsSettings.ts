import { useEffect, useRef } from "react";
import type { FormInstance } from "antd";
import { isAxiosError } from "axios";

import {
  useNotificationSettingsControllerFindOne,
  useNotificationSettingsControllerUpdate,
} from "@/app/api/endpoints";
import type { NotificationSettingDto } from "@/app/api/schemas";
import type { RegisterSettingsTab } from "@/types/settings";

type UseNotificationsSettingsParams = {
  form: FormInstance;
  registerTab?: RegisterSettingsTab;
  schoolId: string;
};

const TOGGLE_FIELDS = [
  "pushEnabled",
  "emailEnabled",
  "smsEnabled",
  "leaveCreated",
  "leaveDecision",
  "timetableChange",
  "attendanceReminder",
  "autoAbsentDigest",
  "subscriptionExpiry",
  "academicTermReminder",
  "feePayment",
  "feeStructureChange",
  "feeDueReminder",
  "feeOverdueDigest",
] as const;

type ToggleField = (typeof TOGGLE_FIELDS)[number];

export function useNotificationsSettings({
  form,
  registerTab,
  schoolId,
}: UseNotificationsSettingsParams) {
  const settingsQuery = useNotificationSettingsControllerFindOne({
    query: {
      enabled: !!schoolId,
      retry: false,
    },
  });
  const { mutateAsync: updateSettings, isPending: isUpdating } =
    useNotificationSettingsControllerUpdate();

  const settings = settingsQuery.data?.data;

  function populate(data?: NotificationSettingDto | null) {
    form.setFieldsValue(
      Object.fromEntries(
        TOGGLE_FIELDS.map((field) => [field, data?.[field] ?? true]),
      ),
    );
  }

  useEffect(() => {
    populate(settings);
    // populate is derived from the current settings and form instance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, form]);

  async function validate() {
    await form.validateFields();
  }

  async function save() {
    const values = form.getFieldsValue(true) as Record<ToggleField, boolean>;
    const payload = Object.fromEntries(
      TOGGLE_FIELDS.map((field) => [field, Boolean(values[field])]),
    );

    try {
      await updateSettings({ data: payload });
      await settingsQuery.refetch();
    } catch (error) {
      throw new Error(
        getErrorMessage(error, "Unable to update notification settings."),
      );
    }
  }

  function reset() {
    populate(settings);
  }

  const actionsRef = useRef({ validate, save, reset });
  actionsRef.current = { validate, save, reset };

  useEffect(() => {
    if (!registerTab) return;

    return registerTab("notifications", {
      validate: () => actionsRef.current.validate(),
      save: () => actionsRef.current.save(),
      reset: () => actionsRef.current.reset(),
    });
  }, [registerTab]);

  return {
    isLoading: settingsQuery.isPending,
    isFetching: settingsQuery.isFetching,
    isUpdating,
  };
}

function getErrorMessage(error: unknown, fallback: string) {
  if (isAxiosError(error)) {
    const body = error.response?.data as
      | { message?: string; data?: { errors?: string[] } }
      | undefined;

    return body?.data?.errors?.[0] ?? body?.message ?? fallback;
  }

  return error instanceof Error ? error.message : fallback;
}
