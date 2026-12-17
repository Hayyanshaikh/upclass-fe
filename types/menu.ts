import type { IconType } from "react-icons";

export type NavItem = {
  label: string;
  shortLabel?: string;
  href: string;
  icon: IconType;
  group?: string;
  badge?: number;
  featured?: boolean;
  permission: string;
  platformOnly?: boolean;
  schoolOnly?: boolean;
  moduleKey?: string;
};
