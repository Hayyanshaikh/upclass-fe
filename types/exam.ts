import type { Dayjs } from "dayjs";
import type { CreateExamDto, ExamDto } from "@/app/api/schemas";

export type ExamStatus =
  | "Scheduled"
  | "Ongoing"
  | "Marks pending"
  | "Completed"
  | "Results published";

export type ExamType =
  | "Mid-term"
  | "Monthly test"
  | "Quiz"
  | "Practical"
  | "Unit test";

export type Exam = ExamDto;

export type ExamRouteParams = {
  id: string;
};

export type ExamFormDateSheetRow = {
  subjectId: string;
  date: Dayjs;
  startTime: Dayjs;
  totalMarks: number;
  passingMarks: number;
};

export type ExamFormValues = {
  name: string;
  type: CreateExamDto["type"];
  term?: string;
  academicYear?: string;
  classes: string[];
  startDate: Dayjs;
  endDate: Dayjs;
  dateSheet: ExamFormDateSheetRow[];
  passingPercentage: number;
  gradingScale: CreateExamDto["gradingScale"];
  showRank: string;
  notifyParents: string;
};

export type ExamFormProps = {
  exam?: Exam;
  onSaved?: () => Promise<unknown> | void;
};

export type ExamDetailsDialogProps = {
  exam: Exam;
  open: boolean;
  onClose: () => void;
  afterClose: () => void;
  onEdit: () => void;
};
