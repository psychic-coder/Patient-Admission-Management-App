export function getLocalTodayString() {
  const today = new Date();
  const year = String(today.getFullYear()).padStart(4, "0");
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isCalendarDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;

  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [
    31,
    leapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  return day <= daysInMonth[month - 1];
}

export function validatePatient(formData, options) {
  const errors = {};

  const name = typeof formData.name === "string" ? formData.name.trim() : "";
  if (!name) {
    errors.name = "Name is required.";
  } else if (name.length > 100) {
    errors.name = "Name must be at most 100 characters.";
  } else if (!/^[A-Za-z]+( [A-Za-z]+)*$/.test(name)) {
    errors.name = "Use letters and single spaces only.";
  }

  const ageText = String(formData.age ?? "").trim();
  if (!ageText) {
    errors.age = "Age is required.";
  } else if (!/^-?\d+$/.test(ageText)) {
    errors.age = "Age must be a whole number.";
  } else if (Number(ageText) < 0 || Number(ageText) > 120) {
    errors.age = "Age must be between 0 and 120.";
  }

  const validOption = (values, value) =>
    Array.isArray(values) && values.includes(value);

  if (!formData.gender) {
    errors.gender = "Gender is required.";
  } else if (!validOption(options?.genders, formData.gender)) {
    errors.gender = "Select a valid gender.";
  }

  if (!formData.ward) {
    errors.ward = "Ward is required.";
  } else if (!validOption(options?.wards, formData.ward)) {
    errors.ward = "Select a valid ward.";
  }

  const departments = options?.departments || {};
  if (!formData.department) {
    errors.department = "Department is required.";
  } else if (!Object.hasOwn(departments, formData.department)) {
    errors.department = "Select a valid department.";
  }

  if (!formData.doctor) {
    errors.doctor = "Doctor is required.";
  } else if (
    !Array.isArray(departments[formData.department]) ||
    !departments[formData.department].includes(formData.doctor)
  ) {
    errors.doctor = "Select a doctor from the selected department.";
  }

  const admissionDate = formData.admissionDate || "";
  if (!admissionDate) {
    errors.admissionDate = "Admission date is required.";
  } else if (!isCalendarDate(admissionDate)) {
    errors.admissionDate = "Enter a valid admission date.";
  } else if (admissionDate > getLocalTodayString()) {
    errors.admissionDate = "Admission date cannot be in the future.";
  }

  if (formData.status && !validOption(options?.statuses, formData.status)) {
    errors.status = "Select a valid status.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
