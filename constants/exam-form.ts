export const examGradingOptions = [
  { label: "A+ to F (default)", value: "letter" },
  { label: "Percentage only", value: "percentage" },
  { label: "Pass / Fail", value: "pass-fail" },
];

export const examYesNoOptions = [
  { label: "Yes", value: "yes" },
  { label: "No", value: "no" },
];

export const examDateSheetDefaults = { totalMarks: 100, passingMarks: 40 };

export const examFormDefaults = {
  classes: [],
  dateSheet: [
    { ...examDateSheetDefaults },
    { ...examDateSheetDefaults },
    { ...examDateSheetDefaults },
  ],
  passingPercentage: 40,
  gradingScale: "letter",
  showRank: "yes",
  notifyParents: "yes",
};
