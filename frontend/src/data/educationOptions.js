export const EDUCATION_LEVEL_OPTIONS = [
  {
    value: "kg_to_5",
    label: "KG to Grade 5",
    groupName: "KG to Grade 5",
    classPlaceholder: "e.g., KG or Grade 4",
  },
  {
    value: "grade_6_to_8",
    label: "Grade 6 to Grade 8",
    groupName: "Grade 6 to Grade 8",
    classPlaceholder: "e.g., Grade 7",
  },
  {
    value: "grade_9_to_10",
    label: "Grade 9 to Grade 10",
    groupName: "Grade 9 to Grade 10",
    classPlaceholder: "e.g., Grade 10",
  },
  {
    value: "grade_11_to_12",
    label: "Grade 11 to Grade 12",
    groupName: "Grade 11 to Grade 12",
    classPlaceholder: "e.g., Grade 11",
  },
  {
    value: "completed_grade_12",
    label: "Completed Grade 12 (Awaiting College Admission)",
    groupName: "Completed Grade 12 (Vacation & Admissions)",
    classPlaceholder: "e.g., Grade 12 Completed",
  },
  {
    value: "college",
    label: "College Student",
    groupName: "College Students",
    classPlaceholder: "e.g., 2nd Year",
  },
  {
    value: "graduate",
    label: "Graduate",
    groupName: "Graduates",
    classPlaceholder: "e.g., Graduated 2026",
  },
];

export const LANGUAGE_OPTIONS = [
  "English",
  "Tamil",
  "Hindi",
  "Telugu",
  "Kannada",
  "Malayalam",
  "Bengali",
  "Marathi",
  "Spanish",
  "French",
  "Other",
];

export const SUGGESTED_INTERESTS = [
  "Coding & Tech",
  "Mathematics",
  "Science & Experiments",
  "Drawing & Painting",
  "Creative Writing",
  "General Knowledge",
  "Public Speaking",
  "Communication Skills",
  "Photography",
  "Music Theory",
  "Sports",
  "Logical Reasoning",
  "Robotics & AI",
  "Design & UI/UX",
];

export function getGroupNameForLevel(levelValue) {
  const found = EDUCATION_LEVEL_OPTIONS.find((item) => item.value === levelValue);
  return found ? found.groupName : "Select Education Level";
}
