import type { Metadata } from "next";
import { Suspense } from "react";
import PlatformSwitch from "@/components/shared/PlatformSwitch";
import Loader from "@/components/ui/Loader";
import WorkEntryForm from "@/components/work-management/WorkEntryForm";
import MobileWorkEntryForm from "@/components/mobile/forms/MobileWorkEntryForm";

export const metadata: Metadata = { title: "Edit work entry | UPCLASS" };

export default function EditWorkEntryPage() {
  return (
    <Suspense fallback={<Loader />}>
      <PlatformSwitch
        desktop={<WorkEntryForm />}
        mobile={<MobileWorkEntryForm />}
      />
    </Suspense>
  );
}
