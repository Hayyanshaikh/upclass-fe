import type {
  ExamDto,
  ExamResultRowDto,
  ExamResultsSummaryDto,
} from "@/app/api/schemas";

export type ExamResult = ExamResultRowDto;

export type PublishResultsDialogProps = {
  exam: ExamDto;
  summary?: ExamResultsSummaryDto;
  open: boolean;
  onClose: () => void;
  afterClose: () => void;
  onPublished?: (message: string) => Promise<unknown> | void;
};
