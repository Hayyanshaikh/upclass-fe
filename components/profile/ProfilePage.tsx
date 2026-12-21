"use client";

import { useEffect, useState } from "react";
import { Form } from "antd";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { LuSave } from "react-icons/lu";
import {
  getUserControllerFindOneQueryKey,
  useUserControllerGetProfile,
  useUserControllerGetProfileDetails,
  useUserControllerUpdateProfile,
  useUserControllerUpdateProfileDetails,
} from "@/app/api/endpoints";
import type { UpdateProfileDto } from "@/app/api/schemas";
import RoleProfileFields from "@/components/profile/RoleProfileFields";
import ErrorDialog from "@/components/shared/ErrorDialog";
import PageHeader from "@/components/shared/PageHeader";
import SuccessDialog from "@/components/shared/SuccessDialog";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import PhotoUpload from "@/components/ui/PhotoUpload";
import SectionCard from "@/components/ui/SectionCard";
import { useStorageStore } from "@/stores/storage";
import { handleImageUpload } from "@/utils/handle-image-upload";
import {
  buildRoleDetailsPayload,
  type TeacherProfileFormValues,
} from "@/utils/teacher-profile";

type ProfileFormValues = {
  name: string;
  email: string;
  phone: string;
  image: File | string | null;
  password?: string;
  confirmPassword?: string;
} & TeacherProfileFormValues;

export default function ProfilePage() {
  const [form] = Form.useForm<ProfileFormValues>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const setValue = useStorageStore((state) => state.setValue);
  const queryClient = useQueryClient();

  const {
    data: profileResponse,
    isLoading,
    isError,
    refetch,
  } = useUserControllerGetProfile({
    query: { refetchOnMount: "always" },
  });
  const profile = profileResponse?.data;
  const roleSlug = profile?.role?.slug;
  const isTeacher = roleSlug === "teacher";

  const {
    data: detailsResponse,
    isLoading: isDetailsLoading,
    refetch: refetchDetails,
  } = useUserControllerGetProfileDetails({
    query: { refetchOnMount: "always", enabled: isTeacher },
  });
  const roleDetails = detailsResponse?.data ?? null;
  const roleImageUrl = isTeacher ? roleDetails?.imageUrl ?? null : null;
  const displayImage = roleImageUrl ?? profile?.imageUrl ?? null;

  const { mutateAsync: updateProfile, isPending: isSavingProfile } =
    useUserControllerUpdateProfile();
  const { mutateAsync: updateProfileDetails, isPending: isSavingDetails } =
    useUserControllerUpdateProfileDetails();
  const isPending = isSavingProfile || isSavingDetails || isUploading;

  useEffect(() => {
    if (!profile) return;
    form.setFieldsValue({
      name: profile.name,
      email: profile.email,
      phone: profile.phone ?? "",
      image: displayImage,
    });
  }, [form, profile, displayImage]);

  async function handleSubmit(values: ProfileFormValues) {
    if (isPending) return;

    setSubmitError(null);
    setSubmitSuccess(null);

    const password = values.password ?? "";
    const confirmPassword = values.confirmPassword ?? "";

    if (password || confirmPassword) {
      if (!password) {
        form.setFields([
          { name: "password", errors: ["Enter a new password."] },
        ]);
        form.scrollToField("password", { focus: true });
        return;
      }

      if (password !== confirmPassword) {
        form.setFields([
          { name: "confirmPassword", errors: ["Passwords do not match."] },
        ]);
        form.scrollToField("confirmPassword", { focus: true });
        return;
      }
    }

    try {
      setIsUploading(values.image instanceof File);

      const image = await handleImageUpload(values.image);

      const rolePayload = roleDetails
        ? buildRoleDetailsPayload(roleSlug, values)
        : null;

      if (rolePayload && values.image instanceof File) {
        rolePayload.imageUrl = image.url;
        rolePayload.imagePublicId = image.publicId;
      }

      const payload: UpdateProfileDto = {
        name: values.name.trim(),
        ...(rolePayload ? {} : { imageUrl: image.url }),
        ...(password ? { password, confirmPassword } : {}),
      };

      const response = await updateProfile({ data: payload });

      if (rolePayload) {
        await updateProfileDetails({ data: rolePayload });
      }

      const refreshed = await refetch();
      const refreshedDetails = rolePayload ? await refetchDetails() : null;
      const nextUser = refreshed.data?.data ?? response.data;
      const nextRoleImage = rolePayload
        ? refreshedDetails?.data?.data?.imageUrl ?? null
        : null;

      setValue("user", nextUser);
      await queryClient.invalidateQueries({
        queryKey: getUserControllerFindOneQueryKey(nextUser.id),
      });
      form.setFieldsValue({
        image: nextRoleImage ?? nextUser.imageUrl ?? null,
      });
      form.resetFields(["password", "confirmPassword"]);
      setSubmitSuccess(response.message);
    } catch (error) {
      const body = isAxiosError(error)
        ? (error.response?.data as
            | { message?: string; data?: { errors?: string[] } }
            | undefined)
        : undefined;
      const message =
        body?.data?.errors?.[0] ??
        body?.message ??
        (error instanceof Error ? error.message : undefined);

      setSubmitError(message ?? "Unable to update profile.");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Profile"
        subtitle="Manage your account details, photo and password."
        breadcrumbs={[{ title: "Profile" }]}
        actions={
          <Button
            className="size-11! p-0! sm:h-11! sm:w-auto! sm:px-4!"
            loading={isPending}
            disabled={!profile}
            onClick={() => form.submit()}
          >
            <LuSave size={18} aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Save changes</span>
          </Button>
        }
      />
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={(values) => void handleSubmit(values)}
        onValuesChange={() => setSubmitError(null)}
        className="flex flex-col gap-6"
      >
        <ErrorDialog
          open={submitError !== null}
          message={submitError ?? ""}
          onClose={() => setSubmitError(null)}
        />
        <SuccessDialog
          open={submitSuccess !== null}
          message={submitSuccess ?? ""}
          onClose={() => setSubmitSuccess(null)}
        />
        {isError && (
          <Alert type="warning" message="Unable to load your profile." />
        )}
        <SectionCard title="Account" autoHeight>
          <div className="flex flex-col gap-5 sm:flex-row">
            <Form.Item name="image">
              <PhotoUpload maxSizeMB={2} alt="Profile photo preview" />
            </Form.Item>
            <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              <Input
                name="name"
                label="Full name"
                placeholder="Enter full name"
                autoComplete="name"
                isRequird
                rules={[{ whitespace: true, message: "Enter your name." }]}
              />
              <Input
                name="email"
                label="Email"
                type="email"
                disabled
                autoComplete="email"
              />
              <Input
                name="phone"
                label="Phone"
                type="tel"
                disabled
                autoComplete="tel"
                placeholder="Not set"
              />
            </div>
          </div>
          <p className="mt-4 text-xs leading-5 text-gray">
            Email and phone number cannot be changed.
          </p>
        </SectionCard>

        <SectionCard title="Password" autoHeight>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              name="password"
              label="New password"
              type="password"
              placeholder="Leave blank to keep current password"
              autoComplete="new-password"
              rules={[
                {
                  min: 8,
                  message: "Password must be at least 8 characters.",
                },
              ]}
            />
            <Input
              name="confirmPassword"
              label="Confirm password"
              type="password"
              placeholder="Re-enter new password"
              autoComplete="new-password"
            />
          </div>
          <p className="mt-4 text-xs leading-5 text-gray">
            Leave both fields blank to keep your current password.
          </p>
        </SectionCard>

        <RoleProfileFields
          roleSlug={roleSlug}
          details={roleDetails}
          isLoading={isDetailsLoading}
        />

        {isLoading && (
          <p className="text-sm text-gray" role="status">
            Loading your profile…
          </p>
        )}
      </Form>
    </div>
  );
}
