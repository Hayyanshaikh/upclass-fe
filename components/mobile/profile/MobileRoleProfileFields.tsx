import type { TeacherProfileDetailsDto } from "@/app/api/schemas";
import MobileTeacherProfileSection from "./MobileTeacherProfileSection";

export default function MobileRoleProfileFields({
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
      return (
        <MobileTeacherProfileSection
          details={details}
          isLoading={isLoading}
        />
      );
    default:
      return null;
  }
}
