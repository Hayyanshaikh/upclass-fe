export type MarksEntryStudent = {
  id: string;
  roll: string;
  name: string;
  marks?: number;
  absent: boolean;
  remarks: string;
};

export type MarksEntryCellProps = {
  student: MarksEntryStudent;
  totalMarks: number;
};
