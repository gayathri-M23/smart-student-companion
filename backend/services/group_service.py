"""Automatic student group assignment and education-level validation helpers."""

EDUCATION_LEVEL_GROUPS = {
    "kg_to_5": "KG to Grade 5",
    "grade_6_to_8": "Grade 6 to Grade 8",
    "grade_9_to_10": "Grade 9 to Grade 10",
    "grade_11_to_12": "Grade 11 to Grade 12",
    "completed_grade_12": "Completed Grade 12 (Vacation & Admissions)",
    "college": "College Students",
    "graduate": "Graduates",
}

VALID_EDUCATION_LEVELS = tuple(EDUCATION_LEVEL_GROUPS.keys())


def is_valid_education_level(level: str) -> bool:
    """Return True if the given education level key is supported."""
    return level in EDUCATION_LEVEL_GROUPS


def assign_learning_group(education_level: str) -> str:
    """Resolve the automatic student group name from an education level key."""
    if education_level not in EDUCATION_LEVEL_GROUPS:
        raise ValueError(f"Unsupported education level: {education_level}")
    return EDUCATION_LEVEL_GROUPS[education_level]
