import dayjs, { type Dayjs } from "dayjs";
import type {
  TeacherProfileDetailsDto,
  UpdateProfileDetailsDto,
  UpdateProfileDetailsDtoGender,
  UpdateProfileDetailsDtoMaritalStatus,
} from "@/app/api/schemas";

export type TeacherProfileFormValues = {
  dateOfBirth?: Dayjs | null;
  gender?: UpdateProfileDetailsDtoGender;
  cnicNo?: string;
  maritalStatus?: UpdateProfileDetailsDtoMaritalStatus;
  employeeId?: string;
  qualification?: string;
  address?: string;
};

export function teacherProfileToFormValues(
  details: TeacherProfileDetailsDto | null,
): Partial<TeacherProfileFormValues> {
  if (!details) return {};

  return {
    dateOfBirth: details.dateOfBirth ? dayjs(details.dateOfBirth) : null,
    gender: details.gender ?? undefined,
    cnicNo: details.cnicNo ?? "",
    maritalStatus: details.maritalStatus ?? undefined,
    employeeId: details.employeeId ?? "",
    qualification: details.qualification ?? "",
    address: details.address ?? "",
  };
}

export function buildTeacherDetailsPayload(
  values: TeacherProfileFormValues,
): UpdateProfileDetailsDto {
  return {
    dateOfBirth: values.dateOfBirth?.format("YYYY-MM-DD") ?? null,
    gender: values.gender,
    cnicNo: values.cnicNo?.trim() || null,
    maritalStatus: values.maritalStatus,
    qualification: values.qualification?.trim() || null,
    address: values.address?.trim() || null,
  };
}

export function buildRoleDetailsPayload(
  roleSlug: string | undefined,
  values: TeacherProfileFormValues,
): UpdateProfileDetailsDto | null {
  switch (roleSlug) {
    case "teacher":
      return buildTeacherDetailsPayload(values);
    default:
      return null;
  }
}
