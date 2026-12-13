"use client";

import { useState } from "react";

type FormState = {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  currentRole: string;
  yearsOfExperience: string;
  linkedinUrl: string;
  newsletter: boolean;
};

const INITIAL_STATE: FormState = {
  fullName: "",
  email: "",
  phone: "",
  location: "",
  currentRole: "",
  yearsOfExperience: "",
  linkedinUrl: "",
  newsletter: false,
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s().-]{9,20}$/;
const MAX_CV_BYTES = 5 * 1024 * 1024;

type Props = {
  jobOpeningSlug?: string;
  title?: string;
  description?: string;
  variant?: "card" | "split" | "underline";
  submitLabel?: string;
};

function inputClass(hasError: boolean, variant: "card" | "split" | "underline") {
  if (variant === "underline") {
    return `mt-2 min-h-10 w-full border-x-0 border-t-0 border-b bg-transparent px-0 py-2 text-sm text-neutral-900 transition-colors placeholder:text-neutral-400 focus:outline-none focus-visible:outline-none ${hasError ? "border-red-400" : "border-neutral-800 focus:border-[#143D29]"}`;
  }
  if (variant === "split") {
    return `mt-2 min-h-11 w-full border-x-0 border-t-0 border-b bg-transparent px-0 text-sm text-ink transition-colors placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-0 ${
      hasError ? "border-red-400" : "border-neutral-300 focus:border-[#143D29]"
    }`;
  }
  return `mt-2 min-h-12 w-full rounded-xl border bg-white px-4 text-sm text-ink transition-colors placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 ${
    hasError
      ? "border-red-400 bg-red-50/20"
      : "border-line hover:border-brand-primary/35 focus:border-brand-primary/35"
  }`;
}

export function CareerApplicationForm({
  jobOpeningSlug,
  title = "Join Our Talent Roster",
  description = "Share your details and CV with us. We review submissions carefully and reach out when a suitable opportunity is available.",
  variant = "card",
  submitLabel = "Submit Application",
}: Props) {
  const [values, setValues] = useState<FormState>(INITIAL_STATE);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function validate() {
    const nextErrors: Record<string, string> = {};
    const fullName = values.fullName.trim();
    const email = values.email.trim();
    const phone = values.phone.trim();
    const location = values.location.trim();
    const currentRole = values.currentRole.trim();
    const years = values.yearsOfExperience.trim();
    const linkedinUrl = values.linkedinUrl.trim();

    if (fullName.length < 2) nextErrors.fullName = "Enter your full name.";
    if (!EMAIL_PATTERN.test(email)) nextErrors.email = "Enter a valid email address.";
    if (!PHONE_PATTERN.test(phone)) {
      nextErrors.phone = "Enter a valid phone number, including +251 if applicable.";
    } else {
      const digits = phone.replace(/\D/g, "");
      if (digits.length < 9 || digits.length > 15) {
        nextErrors.phone = "Enter a valid phone number, including +251 if applicable.";
      }
    }
    if (!location) nextErrors.location = "Enter your location.";
    if (!currentRole) nextErrors.currentRole = "Enter your current role.";
    if (!years || !/^\d+$/.test(years)) {
      nextErrors.yearsOfExperience = "Enter years of experience.";
    } else {
      const parsed = Number(years);
      if (parsed < 0 || parsed > 60) {
        nextErrors.yearsOfExperience = "Enter a value between 0 and 60.";
      }
    }
    if (linkedinUrl) {
      try {
        const url = new URL(linkedinUrl);
        if (!["http:", "https:"].includes(url.protocol)) {
          nextErrors.linkedinUrl = "Enter a valid URL starting with https://.";
        }
      } catch {
        nextErrors.linkedinUrl = "Enter a valid URL starting with https://.";
      }
    }
    if (!cvFile) {
      nextErrors.cv = "Upload your CV as a PDF file.";
    } else {
      const name = cvFile.name.toLowerCase();
      const isPdfType =
        cvFile.type === "application/pdf" ||
        cvFile.type === "application/x-pdf" ||
        cvFile.type === "";
      if (!name.endsWith(".pdf") || !isPdfType) {
        nextErrors.cv = "CV must be a PDF file.";
      } else if (cvFile.size > MAX_CV_BYTES) {
        nextErrors.cv = "CV file size must be 5 MB or less.";
      }
    }

    return nextErrors;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setStatus("error");
      setMessage("Please correct the highlighted fields and try again.");
      return;
    }

    const formData = new FormData();
    if (jobOpeningSlug) {
      formData.set("job_opening_slug", jobOpeningSlug);
    }
    formData.set("full_name", values.fullName.trim());
    formData.set("email", values.email.trim());
    formData.set("phone", values.phone.trim());
    formData.set("location", values.location.trim());
    formData.set("current_role", values.currentRole.trim());
    formData.set("years_of_experience", values.yearsOfExperience.trim());
    formData.set("linkedin_url", values.linkedinUrl.trim());
    if (cvFile) {
      formData.set("cv", cvFile);
    }

    setStatus("submitting");
    try {
      const response = await fetch("/api/careers/applications", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json().catch(() => null)) as
        | { detail?: string; errors?: Record<string, string | string[]> }
        | null;

      if (!response.ok) {
        const fieldErrors: Record<string, string> = {};
        if (data?.errors) {
          for (const [key, value] of Object.entries(data.errors)) {
            const text = Array.isArray(value) ? value[0] : value;
            if (typeof text === "string") {
              const mappedKey =
                key === "full_name"
                  ? "fullName"
                  : key === "current_role"
                    ? "currentRole"
                    : key === "years_of_experience"
                      ? "yearsOfExperience"
                      : key === "linkedin_url"
                        ? "linkedinUrl"
                        : key;
              fieldErrors[mappedKey] = text;
            }
          }
        }
        setErrors(fieldErrors);
        setStatus("error");
        setMessage(
          data?.detail || "We could not submit your application. Please try again.",
        );
        return;
      }

      setStatus("success");
      setMessage(
        jobOpeningSlug
          ? "Your application has been received. Our team will review it and contact you if there is a match."
          : "Thank you. Your details have been added to our talent roster.",
      );
      setValues(INITIAL_STATE);
      setCvFile(null);
      setErrors({});
      const fileInput = event.currentTarget.querySelector<HTMLInputElement>(
        'input[name="cv"]',
      );
      if (fileInput) {
        fileInput.value = "";
      }
    } catch {
      setStatus("error");
      setMessage(
        "We could not submit your application right now. Please check your connection and try again.",
      );
    }
  }

  const field = (name: keyof FormState) => inputClass(Boolean(errors[name]), variant);
  const isUnderline = variant === "underline";
  const idBase = jobOpeningSlug ?? "general";
  const labelClass = isUnderline
    ? "block text-[13px] font-medium text-[#4B5550]"
    : "block text-sm font-medium text-brand-dark";

  const form = (
    <form className={isUnderline ? "space-y-8" : "mt-8 space-y-5"} onSubmit={handleSubmit} noValidate>
      {jobOpeningSlug ? (
        <input type="hidden" name="job_opening_slug" value={jobOpeningSlug} />
      ) : null}
      <div className={isUnderline ? "grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2" : "grid gap-5 sm:grid-cols-2"}>
        <div>
          <label htmlFor={`fullName-${idBase}`} className={labelClass}>
            {isUnderline ? "Full name" : <>Full Name <span className="text-brand-gold">*</span></>}
          </label>
          <input
            id={`fullName-${idBase}`}
            name="full_name"
            type="text"
            autoComplete="name"
            required
            placeholder={isUnderline ? "Your full name" : undefined}
            value={values.fullName}
            onChange={(event) => setField("fullName", event.target.value)}
            className={field("fullName")}
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? `fullName-error-${idBase}` : undefined}
          />
          {errors.fullName ? <p id={`fullName-error-${idBase}`} className="mt-2 text-sm text-red-700">{errors.fullName}</p> : null}
        </div>

        <div>
          <label htmlFor={`email-${idBase}`} className={labelClass}>
            {isUnderline ? "Email address" : <>Email <span className="text-brand-gold">*</span></>}
          </label>
          <input
            id={`email-${idBase}`}
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder={isUnderline ? "name@email.com" : undefined}
            value={values.email}
            onChange={(event) => setField("email", event.target.value)}
            className={field("email")}
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email ? <p className="mt-2 text-sm text-red-700">{errors.email}</p> : null}
        </div>

        <div>
          <label htmlFor={`phone-${idBase}`} className={labelClass}>
            {isUnderline ? "Phone number" : <>Phone Number <span className="text-brand-gold">*</span></>}
          </label>
          <input
            id={`phone-${idBase}`}
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder={isUnderline ? "+251" : "+251 9XX XXX XXX"}
            required
            value={values.phone}
            onChange={(event) => setField("phone", event.target.value)}
            className={field("phone")}
            aria-invalid={Boolean(errors.phone)}
          />
          {errors.phone ? <p className="mt-2 text-sm text-red-700">{errors.phone}</p> : (!isUnderline ? <p className="mt-2 text-xs text-ink-muted">Ethiopian numbers are welcome, including +251 format.</p> : null)}
        </div>

        <div>
          <label htmlFor={`location-${idBase}`} className={labelClass}>
            {isUnderline ? "Location" : <>Location <span className="text-brand-gold">*</span></>}
          </label>
          <input
            id={`location-${idBase}`}
            name="location"
            type="text"
            autoComplete="address-level2"
            placeholder={isUnderline ? "City, country" : "Addis Ababa, Ethiopia"}
            required
            value={values.location}
            onChange={(event) => setField("location", event.target.value)}
            className={field("location")}
            aria-invalid={Boolean(errors.location)}
          />
          {errors.location ? <p className="mt-2 text-sm text-red-700">{errors.location}</p> : null}
        </div>

        <div>
          <label htmlFor={`currentRole-${idBase}`} className={labelClass}>
            {isUnderline ? "Current role" : <>Current Role <span className="text-brand-gold">*</span></>}
          </label>
          <input
            id={`currentRole-${idBase}`}
            name="current_role"
            type="text"
            autoComplete="organization-title"
            placeholder={isUnderline ? "Data analyst" : undefined}
            required
            value={values.currentRole}
            onChange={(event) => setField("currentRole", event.target.value)}
            className={field("currentRole")}
            aria-invalid={Boolean(errors.currentRole)}
          />
          {errors.currentRole ? <p className="mt-2 text-sm text-red-700">{errors.currentRole}</p> : null}
        </div>

        <div>
          <label htmlFor={`years-${idBase}`} className={labelClass}>
            {isUnderline ? "Years of experience" : <>Years of Experience <span className="text-brand-gold">*</span></>}
          </label>
          <input
            id={`years-${idBase}`}
            name="years_of_experience"
            type="number"
            min={0}
            max={60}
            inputMode="numeric"
            placeholder={isUnderline ? "3" : undefined}
            required
            value={values.yearsOfExperience}
            onChange={(event) => setField("yearsOfExperience", event.target.value)}
            className={field("yearsOfExperience")}
            aria-invalid={Boolean(errors.yearsOfExperience)}
          />
          {errors.yearsOfExperience ? <p className="mt-2 text-sm text-red-700">{errors.yearsOfExperience}</p> : null}
        </div>

        <div>
          <label htmlFor={`linkedin-${idBase}`} className={labelClass}>
            {isUnderline ? "LinkedIn profile or personal website" : "LinkedIn / Portfolio / Personal Website"}
          </label>
          <input
            id={`linkedin-${idBase}`}
            name="linkedin_url"
            type="url"
            autoComplete="url"
            placeholder="https://"
            value={values.linkedinUrl}
            onChange={(event) => setField("linkedinUrl", event.target.value)}
            className={field("linkedinUrl")}
            aria-invalid={Boolean(errors.linkedinUrl)}
          />
          {errors.linkedinUrl ? <p className="mt-2 text-sm text-red-700">{errors.linkedinUrl}</p> : null}
        </div>

        <div>
          <label htmlFor={`cv-${idBase}`} className={labelClass}>
            {isUnderline ? "CV or resume" : <>CV / Resume (PDF) <span className="text-brand-gold">*</span></>}
          </label>
          {isUnderline ? (
            <>
              <div className={`relative mt-2 border-b border-dashed py-2 ${errors.cv ? "border-red-400" : "border-neutral-400"}`}>
                <input
                  id={`cv-${idBase}`}
                  name="cv"
                  type="file"
                  accept="application/pdf,.pdf"
                  required
                  onChange={(event) => {
                    setCvFile(event.target.files?.[0] ?? null);
                    setErrors((current) => {
                      if (!current.cv) return current;
                      const next = { ...current };
                      delete next.cv;
                      return next;
                    });
                  }}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  aria-invalid={Boolean(errors.cv)}
                  aria-describedby={errors.cv ? `cv-error-${idBase}` : undefined}
                />
                <div className="pointer-events-none flex items-center justify-between gap-4 text-sm">
                  <span className="font-medium text-[#143D29] underline decoration-[#143D29]/50 underline-offset-4">
                    {cvFile?.name || "Choose a file"}
                  </span>
                  <span className="shrink-0 text-neutral-400">PDF, up to 5 MB</span>
                </div>
              </div>
              {errors.cv ? <p id={`cv-error-${idBase}`} className="mt-2 text-sm text-red-700">{errors.cv}</p> : null}
            </>
          ) : (
            <>
              <input
                id={`cv-${idBase}`}
                name="cv"
                type="file"
                accept="application/pdf,.pdf"
                required
                onChange={(event) => {
                  setCvFile(event.target.files?.[0] ?? null);
                  setErrors((current) => {
                    if (!current.cv) return current;
                    const next = { ...current };
                    delete next.cv;
                    return next;
                  });
                }}
                className="mt-2 block w-full rounded-xl border border-line bg-white px-3 py-3 text-sm text-ink file:mr-4 file:rounded-lg file:border-0 file:bg-brand-primary-soft file:px-4 file:py-2 file:text-sm file:font-semibold file:text-brand-primary hover:file:bg-brand-gold-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
                aria-invalid={Boolean(errors.cv)}
              />
              {errors.cv ? <p className="mt-2 text-sm text-red-700">{errors.cv}</p> : <p className="mt-2 text-xs text-ink-muted">PDF, up to 5 MB.</p>}
            </>
          )}
        </div>
      </div>

      {!jobOpeningSlug ? (
        <div className={isUnderline ? "pt-1" : "pt-1"}>
          <label className="inline-flex items-start gap-3 text-sm text-[#4B5550]">
            <input
              type="checkbox"
              name="newsletter"
              checked={values.newsletter}
              onChange={(event) => setField("newsletter", event.target.checked)}
              className={isUnderline ? "mt-0.5 h-4 w-4 rounded-[2px] border border-neutral-400 text-[#143D29] accent-[#143D29] focus:ring-[#143D29]" : "mt-0.5 h-4 w-4 rounded border-neutral-300 text-[#143D29] focus:ring-[#D9A826]"}
            />
            <span className={isUnderline ? "text-[#4B5550]" : ""}>
              {isUnderline ? "Subscribe to our monthly newsletter" : "Keep me informed about future opportunities and news."}
            </span>
          </label>
        </div>
      ) : null}

      <div className={isUnderline ? "pt-2" : "flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between"}>
        {!isUnderline ? (
          <p className="text-xs leading-6 text-ink-muted">
            By submitting, you confirm the information is accurate and consent to Midroc reviewing it for recruitment purposes.
          </p>
        ) : null}
        <button
          type="submit"
          disabled={status === "submitting"}
          className={isUnderline
            ? "inline-flex items-center border-b-2 border-[#143D29] pb-1.5 text-sm font-semibold text-[#143D29] transition-colors hover:border-[#0C1511] hover:text-[#0C1511] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A826] focus-visible:ring-offset-4"
            : "inline-flex min-h-12 w-full shrink-0 items-center justify-center rounded-xl bg-brand-primary px-6 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(30,86,49,0.18)] transition-all hover:-translate-y-0.5 hover:bg-brand-forest-dark disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 sm:w-auto"}
        >
          {status === "submitting" ? "Submitting..." : submitLabel}
        </button>
      </div>

      {message ? (
        <div
          role={status === "success" ? "status" : "alert"}
          aria-live="polite"
          className={`rounded-xl border px-4 py-3 text-sm ${
            status === "success"
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {message}
        </div>
      ) : null}
    </form>
  );

  if (variant === "split") {
    return (
      <div>
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight text-brand-dark sm:text-3xl">
            {title}
          </h2>
          <p className="mt-4 text-base leading-7 text-ink-muted">{description}</p>
        </div>
        {form}
      </div>
    );
  }

  if (isUnderline) {
    return <div>{form}</div>;
  }

  return (
    <div className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:rounded-3xl sm:p-10">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-gold">
          {jobOpeningSlug ? "Application" : "Talent roster"}
        </p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-brand-dark sm:text-3xl">
          {title}
        </h2>
        <p className="mt-4 text-base leading-7 text-ink-muted">{description}</p>
      </div>
      {form}
    </div>
  );
}
