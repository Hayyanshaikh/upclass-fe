import type { TeacherProfileDetailsDto } from "@/app/api/schemas";
import TeacherProfileSection from "./TeacherProfileSection";

export default function RoleProfileFields({
  roleSlug,
  details,
  isLoading,
}: {
  roleSlug?: string;
  details: TeacherProfileDetailsDto | null;
  isLoading: boolean;
}) {
  switch (roleSlug) {
    case "teacher":
      return <TeacherProfileSection details={details} isLoading={isLoading} />;
    default:
      return null;
  }
}
