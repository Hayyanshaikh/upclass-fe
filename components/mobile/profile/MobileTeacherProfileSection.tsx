"use client";

import { useEffect } from "react";
import { Form } from "antd";
import {
  UpdateProfileDetailsDtoGender,
  UpdateProfileDetailsDtoMaritalStatus,
  type TeacherProfileDetailsDto,
} from "@/app/api/schemas";
import MobileSection from "@/components/mobile/ui/MobileSection";
import DatePicker from "@/components/ui/DatePicker";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import TextArea from "@/components/ui/TextArea";
import { toOptions } from "@/utils/enum-options";
import { teacherProfileToFormValues } from "@/utils/teacher-profile";

const genderOptions = toOptions(UpdateProfileDetailsDtoGender);
const maritalStatusOptions = toOptions(UpdateProfileDetailsDtoMaritalStatus);

export default function MobileTeacherProfileSection({
  details,
  isLoading,
}: {
  details: TeacherProfileDetailsDto | null;
  isLoading: boolean;
}) {
  const form = Form.useFormInstance();

  useEffect(() => {
    if (!details) return;
    form.setFieldsValue(teacherProfileToFormValues(details));
  }, [details, form]);

  return (
    <MobileSection title="Teacher details">
      {isLoading ? (
        <p className="text-sm text-gray" role="status">
          Loading teacher details…
        </p>
      ) : !details ? (
        <p className="text-sm text-gray">
          No teacher record is linked to this account.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          <DatePicker name="dateOfBirth" label="Date of birth" pastOnly />
          <Select
            name="gender"
            label="Gender"
            options={genderOptions}
            placeholder="Select gender"
          />
          <Input
            name="cnicNo"
            label="CNIC no."
            placeholder="00000-0000000-0"
            rules={[
              {
                pattern: /^\d{5}-\d{7}-\d$/,
                message: "Use format 00000-0000000-0.",
              },
            ]}
          />
          <Select
            name="maritalStatus"
            label="Marital status"
            options={maritalStatusOptions}
            placeholder="Select marital status"
          />
          <Input
            name="employeeId"
            label="Employee ID"
            placeholder="Not set"
            disabled
          />
          <Input
            name="qualification"
            label="Qualification"
            placeholder="e.g. M.Sc Mathematics"
          />
          <TextArea
            name="address"
            label="Address"
            rows={2}
            placeholder="Enter address"
          />
        </div>
      )}
    </MobileSection>
  );
}
