import type { LoginResponseUserDto } from "@/app/api/schemas";
import { menuItems } from "@/constants/menu";
import type { NavItem } from "@/types/menu";

// Core modules are always available to every school and never part of a plan.
export const coreModuleKeys = [
  "dashboard",
  "students",
  "teachers",
  "subjects",
  "classes",
  "sections",
  "academic_years",
  "academic_terms",
  "academic_year_terms",
  "periods",
  "leave_policies",
  "leave_policy_settings",
  "users",
  "roles",
  "settings",
];

export function getSubscriptionModules(
  user?: LoginResponseUserDto,
): string[] | null {
  const school = user?.school as
    | { subscription?: { modules?: string[] } | null }
    | undefined;

  return school?.subscription?.modules ?? null;
}

export function isModuleIncluded(moduleKey: string, modules: string[] | null) {
  return (
    coreModuleKeys.includes(moduleKey) || (modules?.includes(moduleKey) ?? false)
  );
}

export function isNavItemAllowed(
  item: NavItem,
  {
    permissionKeys,
    modules,
    isPlatformUser,
  }: {
    permissionKeys: string[];
    modules: string[] | null;
    isPlatformUser: boolean;
  },
) {
  if (!permissionKeys.includes(item.permission)) return false;
  if (item.platformOnly && !isPlatformUser) return false;
  if (item.schoolOnly && isPlatformUser) return false;
  if (!item.moduleKey) return true;
  if (isPlatformUser) return true;

  return modules?.includes(item.moduleKey) ?? false;
}

export function getAllowedMenuItems(user?: LoginResponseUserDto): NavItem[] {
  const permissionKeys =
    user?.role?.permissions?.map((permission) => permission.key) ?? [];
  const isPlatformUser = !user?.school?.id;
  const modules = getSubscriptionModules(user);

  return menuItems.filter((item) =>
    isNavItemAllowed(item, { permissionKeys, modules, isPlatformUser }),
  );
}