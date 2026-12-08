"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Cookies from "js-cookie";
import {
  LuCrown,
  LuLogOut,
  LuSchool,
  LuUserRound,
} from "react-icons/lu";
import MobileConfirmDialog from "@/components/mobile/dialogs/MobileConfirmDialog";
import IconButton from "@/components/mobile/ui/MobileIconButton";
import { useProfileImage } from "@/hooks/useProfileImage";
import { useStorageStore } from "@/stores/storage";
import type { LoginResponseUserDto } from "@/app/api/schemas";

export default function MobileAppBar() {
  const router = useRouter();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const user = useStorageStore((state) => state.values.user) as
    | LoginResponseUserDto
    | undefined;
  const deleteValue = useStorageStore((state) => state.deleteValue);
  const profileImage = useProfileImage();

  const name = user?.name ?? "Admin";
  const schoolName = user?.school?.name;
  const isPlatformUser = !user?.school?.id;

  const firstLetter = name.trim().charAt(0).toUpperCase();

  const handleLogout = () => {
    Cookies.remove("accessToken", { path: "/" });
    deleteValue("user");
    setLogoutOpen(false);
    router.replace("/login");
    router.refresh();
  };

  return (
    <>
      <header className="shrink-0 rounded-b-2xl bg-primary px-4 pt-[env(safe-area-inset-top)] text-background">
        <div className="flex items-center gap-3 py-4">
          <IconButton
            href="/profile"
            label="Open profile"
            className="size-11 overflow-hidden text-sm font-extrabold"
          >
            {profileImage ? (
              <Image
                src={profileImage}
                alt=""
                width={44}
                height={44}
                unoptimized
                className="size-full object-cover"
              />
            ) : firstLetter ? (
              <span aria-hidden="true">{firstLetter}</span>
            ) : (
              <LuUserRound size={20} aria-hidden="true" />
            )}
          </IconButton>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-light">
              {isPlatformUser ? "Platform administration" : "Welcome back"}
            </p>
            <p className="truncate text-lg leading-6 font-extrabold">{name}</p>

            {isPlatformUser ? (
              <span className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-full bg-background/10 px-2.5 py-1 text-xs font-semibold">
                <LuCrown size={12} className="shrink-0" aria-hidden="true" />
                <span className="truncate">Super admin</span>
              </span>
            ) : (
              schoolName && (
                <span className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-full bg-background/10 px-2.5 py-1 text-xs font-semibold">
                  <LuSchool size={12} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">{schoolName}</span>
                </span>
              )
            )}
          </div>

          {/* Notices / subscription requests icon hidden per request
          {isPlatformUser ? (
            <IconButton
              href="/subscription-requests"
              label="View subscription requests"
            >
              <LuInbox size={20} aria-hidden="true" />
            </IconButton>
          ) : (
            <IconButton
              href="/notices"
              label="View notices"
              className="relative"
            >
              <LuBell size={20} aria-hidden="true" />
              <span className="absolute top-2 right-2 size-2 rounded-full bg-secondary ring-2 ring-primary" />
            </IconButton>
          )}
          */}

          <IconButton label="Log out" onClick={() => setLogoutOpen(true)}>
            <LuLogOut size={20} aria-hidden="true" />
          </IconButton>
        </div>
      </header>

      <MobileConfirmDialog
        open={logoutOpen}
        title="Log out?"
        description="Are you sure you want to log out of your account?"
        confirmText="Log out"
        cancelText="Cancel"
        danger
        onConfirm={handleLogout}
        onClose={() => setLogoutOpen(false)}
      />
    </>
  );
}
