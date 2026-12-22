import type { SchoolDto } from "@/app/api/schemas";
import type { Dayjs } from "dayjs";

export type SchoolFormValues = {
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  status: string;
  adminPassword?: string;
};

export type SchoolSetupValues = {
  classes?: string;
  sections?: string;
  openingTime?: Dayjs;
  closingTime?: Dayjs;
  workingDays?: string[];
};

export type SchoolFormProps = {
  school?: SchoolDto;
};
