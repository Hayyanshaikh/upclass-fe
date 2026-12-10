"use client";

import { useEffect, useState } from "react";
import { LuBellRing } from "react-icons/lu";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { usePushNotifications } from "@/hooks/usePushNotifications";

// Browsers only show the permission prompt from a real user gesture, so the
// app asks in its own dialog on open; "Allow" then triggers the browser prompt.
// The dialog cannot be dismissed: it closes only once permission is granted
// (or denied at the browser level, which the app cannot override).
export default function PushPermissionPrompt() {
  const { status, isEnabling, enablePush } = usePushNotifications();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (status !== "disabled") {
      setOpen(false);
      return;
    }

    const timer = window.setTimeout(() => setOpen(true), 1500);

    return () => window.clearTimeout(timer);
  }, [status]);

  async function allow() {
    await enablePush();
  }

  return (
    <Dialog
      open={open}
      title="Turn on notifications"
      onConfirm={allow}
      onClose={() => {}}
      closable={false}
      width={420}
      footer={
        <div className="flex justify-end">
          <Button onClick={allow} loading={isEnabling}>
            Allow notifications
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <LuBellRing size={18} aria-hidden="true" />
        </span>
        <p className="text-sm font-medium text-gray">
          Get important alerts even when the app is closed.
        </p>
      </div>
    </Dialog>
  );
}
