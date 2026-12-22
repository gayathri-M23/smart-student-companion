import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Layers,
  Loader2,
  Lock,
  Plus,
  ShieldAlert,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import {
  EDUCATION_LEVEL_OPTIONS,
  LANGUAGE_OPTIONS,
  SUGGESTED_INTERESTS,
  getGroupNameForLevel,
} from "../data/educationOptions";

function computeAgeFromDob(dobStr) {
  if (!dobStr) return "";
  const dob = new Date(`${dobStr}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return "";
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 0 ? String(age) : "";
}

function countDigits(val) {
  return (val || "").replace(/\D/g, "").length;
}

export default function StudentProfileForm({
  initialValues = {},
  mode = "onboarding",
  onSubmit,
  submitting = false,
  serverError = "",
}) {
  const [form, setForm] = useState({
    full_name: initialValues.full_name || "",
    date_of_birth: initialValues.date_of_birth || "",
    age: initialValues.age ? String(initialValues.age) : "",
    preferred_language: initialValues.preferred_language || "English",
    city: initialValues.city || "",
    mobile_number: initialValues.mobile_number || "",
    parent_contact_number: initialValues.parent_contact_number || "",
    parent_consent_confirmed: Boolean(initialValues.parent_consent_confirmed),
    education_level: initialValues.education_level || "grade_9_to_10",
    school_or_college_name: initialValues.school_or_college_name || "",
    current_class_or_year: initialValues.current_class_or_year || "",
    course_or_domain: initialValues.course_or_domain || "",
    degree: initialValues.degree || "",
    department: initialValues.department || "",
    current_semester: initialValues.current_semester || "",
    subjectsText: Array.isArray(initialValues.subjects)
      ? initialValues.subjects.join(", ")
      : "",
    interests: Array.isArray(initialValues.interests) ? initialValues.interests : [],
  });

  const [customInterest, setCustomInterest] = useState("");
  const [errors, setErrors] = useState({});

  const numericAge = Number(form.age);
  const isMinor = Number.isFinite(numericAge) && form.age !== "" && numericAge < 18;
  const selectedLevelObj = EDUCATION_LEVEL_OPTIONS.find(
    (opt) => opt.value === form.education_level
  );
  const showCollegeFields =
    form.education_level === "college" || form.education_level === "graduate";

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleDobChange = (e) => {
    const dob = e.target.value;
    const calculatedAge = computeAgeFromDob(dob);
    setForm((prev) => ({
      ...prev,
      date_of_birth: dob,
      age: calculatedAge || prev.age,
    }));
    setErrors((prev) => ({
      ...prev,
      date_of_birth: undefined,
      age: undefined,
    }));
  };

  const toggleInterest = (item) => {
    setForm((prev) => {
      const exists = prev.interests.some(
        (existing) => existing.toLowerCase() === item.toLowerCase()
      );
      const next = exists
        ? prev.interests.filter((existing) => existing.toLowerCase() !== item.toLowerCase())
        : [...prev.interests, item];
      return { ...prev, interests: next };
    });
    if (errors.interests) {
      setErrors((prev) => ({ ...prev, interests: undefined }));
    }
  };

  const addCustomInterest = () => {
    const trimmed = customInterest.trim();
    if (!trimmed) return;
    const exists = form.interests.some(
      (item) => item.toLowerCase() === trimmed.toLowerCase()
    );
    if (!exists) {
      setForm((prev) => ({ ...prev, interests: [...prev.interests, trimmed] }));
    }
    setCustomInterest("");
    if (errors.interests) {
      setErrors((prev) => ({ ...prev, interests: undefined }));
    }
  };

  const validate = () => {
    const next = {};
    if (!form.full_name.trim() || form.full_name.trim().length < 2) {
      next.full_name = "Full name is required (at least 2 characters).";
    }
    if (!form.date_of_birth) {
      next.date_of_birth = "Date of birth is required.";
    }
    const parsedAge = parseInt(form.age, 10);
    if (Number.isNaN(parsedAge) || parsedAge < 3 || parsedAge > 100) {
      next.age = "Please enter a valid age between 3 and 100.";
    }
    if (!form.preferred_language) {
      next.preferred_language = "Please choose your preferred language.";
    }
    if (!form.city.trim() || form.city.trim().length < 2) {
      next.city = "Please enter your city.";
    }
    if (countDigits(form.mobile_number) < 7 || countDigits(form.mobile_number) > 15) {
      next.mobile_number = "Please enter a valid mobile number (7–15 digits).";
    }
    if (isMinor) {
      if (
        countDigits(form.parent_contact_number) < 7 ||
        countDigits(form.parent_contact_number) > 15
      ) {
        next.parent_contact_number =
          "Parent/guardian contact number is required for students under 18.";
      }
      if (!form.parent_consent_confirmed) {
        next.parent_consent_confirmed =
          "Please confirm parent/guardian consent for a minor account.";
      }
    }
    if (!form.education_level) {
      next.education_level = "Please select your education level.";
    }
    if (!form.school_or_college_name.trim() || form.school_or_college_name.trim().length < 2) {
      next.school_or_college_name = "Please enter your school or college name.";
    }
    if (!form.current_class_or_year.trim()) {
      next.current_class_or_year = "Please enter your current class or academic year.";
    }
    if (
      ["grade_11_to_12", "completed_grade_12", "college", "graduate"].includes(
        form.education_level
      ) &&
      !form.course_or_domain.trim()
    ) {
      next.course_or_domain = "Please specify your stream, course, or domain.";
    }
    if (form.education_level === "college") {
      if (!form.degree.trim()) next.degree = "Please enter your degree.";
      if (!form.department.trim()) next.department = "Please enter your department.";
      if (!form.current_semester.trim()) {
        next.current_semester = "Please enter your current semester.";
      }
    }
    if (form.interests.length === 0) {
      next.interests = "Please select or add at least one interest.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const subjects = form.subjectsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await onSubmit({
        full_name: form.full_name.trim(),
        age: parseInt(form.age, 10),
        date_of_birth: form.date_of_birth,
        preferred_language: form.preferred_language,
        city: form.city.trim(),
        mobile_number: form.mobile_number.trim(),
        parent_contact_number: isMinor ? form.parent_contact_number.trim() : "",
        parent_consent_confirmed: isMinor ? form.parent_consent_confirmed : false,
        education_level: form.education_level,
        school_or_college_name: form.school_or_college_name.trim(),
        current_class_or_year: form.current_class_or_year.trim(),
        course_or_domain: form.course_or_domain.trim(),
        degree: showCollegeFields ? form.degree.trim() : "",
        department: showCollegeFields ? form.department.trim() : "",
        current_semester: showCollegeFields ? form.current_semester.trim() : "",
        subjects: showCollegeFields ? subjects : [],
        interests: form.interests,
      });
    } catch (err) {
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      {/* Privacy Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-xs sm:text-sm text-navy-900">
        <Lock className="h-5 w-5 shrink-0 text-blue-600 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Privacy Guarantee:</strong> Your mobile number, email address, date of birth, and parent/guardian contact details are kept strictly private and are never shown on public leaderboards or shared with other students.
        </p>
      </div>

      {/* Section 1: Personal Details */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-navy-900 border-b border-slate-100 pb-2">
          1. Personal Information
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ob_full_name" className="block text-sm font-semibold text-navy-900 mb-1.5">
              Full Name
            </label>
            <input
              id="ob_full_name"
              type="text"
              value={form.full_name}
              onChange={(e) => setField("full_name", e.target.value)}
              placeholder="Your full name"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple focus:ring-2 focus:ring-purple-100 outline-none"
            />
            {errors.full_name && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.full_name}</p>
            )}
          </div>

          <div>
            <label htmlFor="ob_language" className="block text-sm font-semibold text-navy-900 mb-1.5">
              Preferred Language
            </label>
            <select
              id="ob_language"
              value={form.preferred_language}
              onChange={(e) => setField("preferred_language", e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple focus:ring-2 focus:ring-purple-100 outline-none"
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
            {errors.preferred_language && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.preferred_language}</p>
            )}
          </div>

          <div>
            <label htmlFor="ob_dob" className="block text-sm font-semibold text-navy-900 mb-1.5">
              Date of Birth
            </label>
            <input
              id="ob_dob"
              type="date"
              value={form.date_of_birth}
              onChange={handleDobChange}
              max={new Date().toISOString().split("T")[0]}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple focus:ring-2 focus:ring-purple-100 outline-none"
            />
            {errors.date_of_birth && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.date_of_birth}</p>
            )}
          </div>

          <div>
            <label htmlFor="ob_age" className="block text-sm font-semibold text-navy-900 mb-1.5">
              Age
            </label>
            <input
              id="ob_age"
              type="number"
              min="3"
              max="100"
              value={form.age}
              onChange={(e) => setField("age", e.target.value)}
              placeholder="e.g., 16"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple focus:ring-2 focus:ring-purple-100 outline-none"
            />
            {errors.age && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.age}</p>
            )}
          </div>

          <div>
            <label htmlFor="ob_city" className="block text-sm font-semibold text-navy-900 mb-1.5">
              City
            </label>
            <input
              id="ob_city"
              type="text"
              value={form.city}
              onChange={(e) => setField("city", e.target.value)}
              placeholder="e.g., Chennai"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple focus:ring-2 focus:ring-purple-100 outline-none"
            />
            {errors.city && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.city}</p>
            )}
          </div>

          <div>
            <label htmlFor="ob_mobile" className="block text-sm font-semibold text-navy-900 mb-1.5">
              Mobile Number
            </label>
            <input
              id="ob_mobile"
              type="tel"
              value={form.mobile_number}
              onChange={(e) => setField("mobile_number", e.target.value)}
              placeholder="e.g., +91 9876543210"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple focus:ring-2 focus:ring-purple-100 outline-none"
            />
            {errors.mobile_number && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.mobile_number}</p>
            )}
          </div>
        </div>

        {/* Minor Parent/Guardian Consent Section */}
        {isMinor && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-4">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-navy-900">
                  Parent / Guardian Consent Required (Under 18)
                </h3>
                <p className="text-xs text-slate-700 mt-0.5">
                  To protect younger learners, students under 18 must provide a parent or guardian contact number and confirm parental consent.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="ob_parent_contact"
                className="block text-sm font-semibold text-navy-900 mb-1.5"
              >
                Parent / Guardian Contact Number
              </label>
              <input
                id="ob_parent_contact"
                type="tel"
                value={form.parent_contact_number}
                onChange={(e) => setField("parent_contact_number", e.target.value)}
                placeholder="Parent or guardian mobile number"
                className="w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple focus:ring-2 focus:ring-purple-100 outline-none"
              />
              {errors.parent_contact_number && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.parent_contact_number}
                </p>
              )}
            </div>

            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.parent_consent_confirmed}
                onChange={(e) => setField("parent_consent_confirmed", e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-amber-400 text-brand-purple focus:ring-brand-purple"
              />
              <span className="text-xs sm:text-sm font-medium text-navy-900">
                I confirm that my parent or legal guardian is aware of and consents to my use of Smart Student Companion.
              </span>
            </label>
            {errors.parent_consent_confirmed && (
              <p className="text-xs font-medium text-red-600">
                {errors.parent_consent_confirmed}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Section 2: Academic Details & Auto Learning Group */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <h2 className="text-lg font-bold text-navy-900">
            2. Education &amp; Automatic Learning Group
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-brand-purple">
            <Layers className="h-3.5 w-3.5" />
            Group: {getGroupNameForLevel(form.education_level)}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ob_level" className="block text-sm font-semibold text-navy-900 mb-1.5">
              Current Education Level
            </label>
            <select
              id="ob_level"
              value={form.education_level}
              onChange={(e) => setField("education_level", e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple focus:ring-2 focus:ring-purple-100 outline-none"
            >
              {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {errors.education_level && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.education_level}</p>
            )}
          </div>

          <div>
            <label htmlFor="ob_class" className="block text-sm font-semibold text-navy-900 mb-1.5">
              Current Class or Academic Year
            </label>
            <input
              id="ob_class"
              type="text"
              value={form.current_class_or_year}
              onChange={(e) => setField("current_class_or_year", e.target.value)}
              placeholder={selectedLevelObj?.classPlaceholder || "e.g., Grade 10"}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple focus:ring-2 focus:ring-purple-100 outline-none"
            />
            {errors.current_class_or_year && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.current_class_or_year}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="ob_institution"
              className="block text-sm font-semibold text-navy-900 mb-1.5"
            >
              School or College Name
            </label>
            <input
              id="ob_institution"
              type="text"
              value={form.school_or_college_name}
              onChange={(e) => setField("school_or_college_name", e.target.value)}
              placeholder="Enter your school or college name"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple focus:ring-2 focus:ring-purple-100 outline-none"
            />
            {errors.school_or_college_name && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.school_or_college_name}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="ob_domain" className="block text-sm font-semibold text-navy-900 mb-1.5">
              Course and Domain
            </label>
            <input
              id="ob_domain"
              type="text"
              value={form.course_or_domain}
              onChange={(e) => setField("course_or_domain", e.target.value)}
              placeholder="e.g., Science / Computer Science / General"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple focus:ring-2 focus:ring-purple-100 outline-none"
            />
            {errors.course_or_domain && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.course_or_domain}</p>
            )}
          </div>
        </div>

        {/* College & Graduate details */}
        {showCollegeFields && (
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
              <GraduationCap className="h-5 w-5 text-brand-purple" />
              College &amp; Degree Details
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ob_degree" className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Degree
                </label>
                <input
                  id="ob_degree"
                  type="text"
                  value={form.degree}
                  onChange={(e) => setField("degree", e.target.value)}
                  placeholder="e.g., B.E. / B.Tech / B.Sc."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
                {errors.degree && (
                  <p className="mt-1 text-xs font-medium text-red-600">{errors.degree}</p>
                )}
              </div>

              <div>
                <label htmlFor="ob_dept" className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Department
                </label>
                <input
                  id="ob_dept"
                  type="text"
                  value={form.department}
                  onChange={(e) => setField("department", e.target.value)}
                  placeholder="e.g., Computer Science & Engineering"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
                {errors.department && (
                  <p className="mt-1 text-xs font-medium text-red-600">{errors.department}</p>
                )}
              </div>

              <div>
                <label htmlFor="ob_sem" className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Current Semester
                </label>
                <input
                  id="ob_sem"
                  type="text"
                  value={form.current_semester}
                  onChange={(e) => setField("current_semester", e.target.value)}
                  placeholder="e.g., Semester 4"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
                {errors.current_semester && (
                  <p className="mt-1 text-xs font-medium text-red-600">{errors.current_semester}</p>
                )}
              </div>

              <div>
                <label htmlFor="ob_subjects" className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Current Subjects (comma-separated)
                </label>
                <input
                  id="ob_subjects"
                  type="text"
                  value={form.subjectsText}
                  onChange={(e) => setField("subjectsText", e.target.value)}
                  placeholder="e.g., Data Structures, DBMS, Operating Systems"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Section 3: Student Interests */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-purple" />
            3. Student Interests
          </h2>
          <span className="text-xs font-medium text-slate-500">
            {form.interests.length} selected
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {SUGGESTED_INTERESTS.map((interest) => {
            const active = form.interests.some(
              (item) => item.toLowerCase() === interest.toLowerCase()
            );
            return (
              <button
                key={interest}
                type="button"
                onClick={() => toggleInterest(interest)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all border ${
                  active
                    ? "border-brand-purple bg-brand-purple text-white shadow-sm"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-purple/50 hover:bg-purple-50"
                }`}
              >
                {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                {interest}
              </button>
            );
          })}
        </div>

        {/* Custom interests */}
        <div className="flex gap-2 max-w-md">
          <input
            type="text"
            value={customInterest}
            onChange={(e) => setCustomInterest(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomInterest();
              }
            }}
            placeholder="Add another interest (e.g., Astronomy)"
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
          />
          <button
            type="button"
            onClick={addCustomInterest}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4 text-brand-purple" />
            Add
          </button>
        </div>

        {form.interests.filter(
          (item) =>
            !SUGGESTED_INTERESTS.some((s) => s.toLowerCase() === item.toLowerCase())
        ).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {form.interests
              .filter(
                (item) =>
                  !SUGGESTED_INTERESTS.some((s) => s.toLowerCase() === item.toLowerCase())
              )
              .map((custom) => (
                <span
                  key={custom}
                  className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-navy-900"
                >
                  {custom}
                  <button
                    type="button"
                    onClick={() => toggleInterest(custom)}
                    aria-label={`Remove ${custom}`}
                    className="rounded-full p-0.5 hover:bg-indigo-200"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
          </div>
        )}

        {errors.interests && (
          <p className="text-xs font-medium text-red-600">{errors.interests}</p>
        )}
      </section>

      <div className="pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-8 py-3.5 text-sm font-bold text-white shadow-glow transition-all hover:opacity-95 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {mode === "edit" ? "Saving Changes..." : "Completing Setup..."}
            </>
          ) : (
            <>
              <UserCheck className="h-4 w-4" />
              {mode === "edit"
                ? "Save Profile & Update Learning Group"
                : "Complete Onboarding & Enter Platform"}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
