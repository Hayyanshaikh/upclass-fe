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
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobileSection from "@/components/mobile/ui/MobileSection";
import MobileRoleProfileFields from "@/components/mobile/profile/MobileRoleProfileFields";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import PhotoUpload from "@/components/ui/PhotoUpload";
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

type Feedback = {
  tone: "success" | "error";
  title?: string;
  message: string;
};

export default function MobileProfile() {
  const [form] = Form.useForm<ProfileFormValues>();
  const [feedback, setFeedback] = useState<Feedback | null>(null);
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
      setFeedback({
        tone: "success",
        title: "Profile updated",
        message: response.message,
      });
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

      setFeedback({
        tone: "error",
        title: "Unable to update profile",
        message: message ?? "Unable to update profile.",
      });
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-lg font-bold text-dark">Profile</h1>
        <p className="mt-0.5 text-xs text-gray">
          Manage your account details, photo and password.
        </p>
      </div>

      {isError && (
        <div className="flex items-center justify-between gap-3 rounded-md bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">
          <span>Unable to load your profile.</span>
          <Button variant="link" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      )}

      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={(values) => void handleSubmit(values)}
        className="flex flex-col gap-4"
      >
        <MobileSection title="Account">
          <div className="flex flex-col gap-4">
            <div className="flex justify-center">
              <Form.Item name="image">
                <PhotoUpload maxSizeMB={2} alt="Profile photo preview" />
              </Form.Item>
            </div>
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
            <p className="text-xs leading-5 text-gray">
              Email and phone number cannot be changed.
            </p>
          </div>
        </MobileSection>

        <MobileSection title="Password">
          <div className="flex flex-col gap-4">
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
        </MobileSection>

        <MobileRoleProfileFields
          roleSlug={roleSlug}
          details={roleDetails}
          isLoading={isDetailsLoading}
        />

        <Button
          type="submit"
          fullWidth
          loading={isPending}
          disabled={!profile}
          className="min-h-12! gap-2 font-bold"
        >
          <LuSave size={16} aria-hidden="true" />
          Save changes
        </Button>
      </Form>

      {isLoading && (
        <p className="text-sm text-gray" role="status">
          Loading your profile…
        </p>
      )}

      <MobileFeedbackDialog
        open={feedback !== null}
        tone={feedback?.tone ?? "success"}
        title={feedback?.title}
        message={feedback?.message ?? ""}
        onClose={() => setFeedback(null)}
      />
    </div>
  );
}
