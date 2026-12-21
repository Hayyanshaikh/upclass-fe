"use client";

import { useEffect } from "react";
import { Form } from "antd";
import {
  UpdateProfileDetailsDtoGender,
  UpdateProfileDetailsDtoMaritalStatus,
  type TeacherProfileDetailsDto,
} from "@/app/api/schemas";
import DatePicker from "@/components/ui/DatePicker";
import Input from "@/components/ui/Input";
import SectionCard from "@/components/ui/SectionCard";
import Select from "@/components/ui/Select";
import TextArea from "@/components/ui/TextArea";
import { toOptions } from "@/utils/enum-options";
import { teacherProfileToFormValues } from "@/utils/teacher-profile";

const genderOptions = toOptions(UpdateProfileDetailsDtoGender);
const maritalStatusOptions = toOptions(UpdateProfileDetailsDtoMaritalStatus);

export default function TeacherProfileSection({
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
    <SectionCard title="Teacher details" autoHeight>
      {isLoading ? (
        <p className="text-sm text-gray" role="status">
          Loading teacher details…
        </p>
      ) : !details ? (
        <p className="text-sm text-gray">
          No teacher record is linked to this account.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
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
          <div className="md:col-span-2 xl:col-span-3">
            <TextArea
              name="address"
              label="Address"
              rows={2}
              placeholder="Enter address"
            />
          </div>
        </div>
      )}
    </SectionCard>
  );
}
