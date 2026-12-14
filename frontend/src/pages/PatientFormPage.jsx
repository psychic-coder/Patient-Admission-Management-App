import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  createPatient,
  getOptions,
  getPatient,
  updatePatient,
} from "../api.js";
import { getLocalTodayString, validatePatient } from "../validation.js";

const emptyPatient = {
  name: "",
  age: "",
  gender: "",
  ward: "",
  department: "",
  doctor: "",
  admissionDate: "",
  status: "Admitted",
};

function isAbortError(error) {
  return error?.name === "AbortError";
}

function PatientFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [options, setOptions] = useState(null);
  const [patient, setPatient] = useState(emptyPatient);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    setError("");

    async function loadForm() {
      try {
        const loadedOptions = await getOptions(controller.signal);
        setOptions(loadedOptions);

        if (id) {
          setLoading(true);
          const loadedPatient = await getPatient(id, controller.signal);
          setPatient({
            name: loadedPatient.name,
            age: String(loadedPatient.age),
            gender: loadedPatient.gender,
            ward: loadedPatient.ward,
            department: loadedPatient.department,
            doctor: loadedPatient.doctor,
            admissionDate: loadedPatient.admissionDate,
            status: loadedPatient.status,
          });
        }
      } catch (error) {
        if (!isAbortError(error)) setError(error.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadForm();
    return () => controller.abort();
  }, [id]);

  const doctors = options?.departments[patient.department] || [];

  function updateField(field, value) {
    setPatient((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const validation = validatePatient(patient, options);
    setFieldErrors(validation.errors);
    if (!validation.isValid) return;

    setSaving(true);
    const payload = { ...patient, age: Number(patient.age) };
    try {
      if (id) {
        await updatePatient(id, payload);
      } else {
        await createPatient(payload);
      }
      navigate("/");
    } catch (error) {
      const backendErrors = error.errors || {};
      setFieldErrors(backendErrors);
      setError(Object.keys(backendErrors).length ? "" : error.message);
    } finally {
      setSaving(false);
    }
  }

  function inputClass(field) {
    return `field-control mt-2 ${fieldErrors[field] ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100" : ""}`;
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-muted shadow-card">
        Loading patient…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/" className="text-sm font-semibold text-brand hover:text-brand-dark">
        ← Back to admissions
      </Link>
      <div className="mb-7 mt-5">
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.14em] text-brand">
          Patient records
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          {id ? "Edit patient" : "Add patient"}
        </h1>
        <p className="mt-2 text-muted">
          Enter the patient details and admission information below.
        </p>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="alert">
          {error}
        </div>
      )}

      <form noValidate onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="field-label sm:col-span-2" htmlFor="patient-name">
            Patient name
            <input
              id="patient-name"
              className={inputClass("name")}
              value={patient.name}
              onChange={(event) => updateField("name", event.target.value)}
              autoComplete="name"
              required
              maxLength={100}
            />
            {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
          </label>

          <label className="field-label" htmlFor="patient-age">
            Age
            <input
              id="patient-age"
              className={inputClass("age")}
              type="number"
              min="0"
              max="120"
              step="1"
              value={patient.age}
              onChange={(event) => updateField("age", event.target.value)}
              required
            />
            {fieldErrors.age && <span className="field-error">{fieldErrors.age}</span>}
          </label>

          <label className="field-label" htmlFor="patient-gender">
            Gender
            <select
              id="patient-gender"
              className={inputClass("gender")}
              value={patient.gender}
              onChange={(event) => updateField("gender", event.target.value)}
              required
            >
              <option value="">Select gender</option>
              {(options?.genders || []).map((item) => <option key={item}>{item}</option>)}
            </select>
            {fieldErrors.gender && <span className="field-error">{fieldErrors.gender}</span>}
          </label>

          <label className="field-label" htmlFor="patient-ward">
            Ward
            <select
              id="patient-ward"
              className={inputClass("ward")}
              value={patient.ward}
              onChange={(event) => updateField("ward", event.target.value)}
              required
            >
              <option value="">Select ward</option>
              {(options?.wards || []).map((item) => <option key={item}>{item}</option>)}
            </select>
            {fieldErrors.ward && <span className="field-error">{fieldErrors.ward}</span>}
          </label>

          <label className="field-label" htmlFor="patient-department">
            Department
            <select
              id="patient-department"
              className={inputClass("department")}
              value={patient.department}
              onChange={(event) => {
                updateField("department", event.target.value);
                updateField("doctor", "");
              }}
              required
            >
              <option value="">Select department</option>
              {Object.keys(options?.departments || {}).map((item) => <option key={item}>{item}</option>)}
            </select>
            {fieldErrors.department && <span className="field-error">{fieldErrors.department}</span>}
          </label>

          <label className="field-label" htmlFor="patient-doctor">
            Doctor
            <select
              id="patient-doctor"
              className={inputClass("doctor")}
              value={patient.doctor}
              onChange={(event) => updateField("doctor", event.target.value)}
              required
              disabled={!patient.department}
            >
              <option value="">Select doctor</option>
              {doctors.map((item) => <option key={item}>{item}</option>)}
            </select>
            {fieldErrors.doctor && <span className="field-error">{fieldErrors.doctor}</span>}
          </label>

          <label className="field-label" htmlFor="admission-date">
            Admission date
            <input
              id="admission-date"
              className={inputClass("admissionDate")}
              type="date"
              value={patient.admissionDate}
              max={getLocalTodayString()}
              onChange={(event) => updateField("admissionDate", event.target.value)}
              required
            />
            {fieldErrors.admissionDate && <span className="field-error">{fieldErrors.admissionDate}</span>}
          </label>

          <label className="field-label" htmlFor="patient-status">
            Status
            <select
              id="patient-status"
              className={inputClass("status")}
              value={patient.status}
              onChange={(event) => updateField("status", event.target.value)}
              required
            >
              {(options?.statuses || []).map((item) => <option key={item}>{item}</option>)}
            </select>
            {fieldErrors.status && <span className="field-error">{fieldErrors.status}</span>}
          </label>
        </div>

        <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
          <Link to="/" className="button-secondary justify-center">Cancel</Link>
          <button type="submit" className="button-primary justify-center" disabled={saving}>
            {saving ? "Saving..." : id ? "Save changes" : "Create admission"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default PatientFormPage;
