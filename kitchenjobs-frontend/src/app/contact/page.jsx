"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  Clock,
  Headphones,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import {
  getFriendlyErrorMessage,
  readApiJson,
} from "@/lib/apiErrors";
import { containsProhibitedFormContent } from "@/lib/formSecurity";
import { useLanguage } from "@/i18n/useLanguage";
import PlatformSocialLinks from "@/components/common/PlatformSocialLinks";
import { focusFirstInvalidField } from "@/lib/formValidation";

const namePattern = /^[\p{L}\p{M}][\p{L}\p{M}\s.'-]{1,79}$/u;
const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const subjectPattern = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}\s.,'()&/-]{4,119}$/u;
const messagePattern = /^[\s\S]{20,1000}$/;
const inputClass =
  "w-full rounded-2xl border border-orange-100 bg-white px-5 py-4 text-sm outline-none transition-all duration-300 focus:border-[#F97316] focus:shadow-[0_0_0_4px_rgba(249,115,22,0.12)]";
const errorInputClass = "border-red-300 focus:border-red-500 focus:shadow-[0_0_0_4px_rgba(239,68,68,0.12)]";

export default function ContactUsPage() {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    website: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef(null);
  const focusErrorsAfterRender = useRef(false);

  useEffect(() => {
    if (!focusErrorsAfterRender.current) return;
    focusErrorsAfterRender.current = false;
    focusFirstInvalidField(formRef.current, formErrors);
  }, [formErrors]);

  const getInputClass = (fieldName) =>
    `${inputClass} ${formErrors[fieldName] ? errorInputClass : ""}`;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
    setFormErrors((current) => ({
      ...current,
      [name]: "",
    }));
    setSuccessMessage("");
    setSubmitError("");
  };

  const validateContactForm = () => {
    const errors = {};
    const name = formData.name.trim();
    const email = formData.email.trim();
    const subject = formData.subject.trim();
    const message = formData.message.trim();

    if (!name) {
      errors.name = t("contactNameRequired");
    } else if (!namePattern.test(name)) {
      errors.name =
        t("contactNameInvalid");
    }

    if (!email) {
      errors.email = t("contactEmailRequired");
    } else if (!emailPattern.test(email)) {
      errors.email = t("contactEmailInvalid");
    }

    if (!subject) {
      errors.subject = t("contactSubjectRequired");
    } else if (containsProhibitedFormContent(subject)) {
      errors.subject = t("contactUnsafeContent");
    } else if (!subjectPattern.test(subject)) {
      errors.subject = t("contactSubjectInvalid");
    }

    if (!message) {
      errors.message = t("contactMessageRequired");
    } else if (containsProhibitedFormContent(message)) {
      errors.message = t("contactUnsafeContent");
    } else if (!messagePattern.test(message)) {
      errors.message = t("contactMessageInvalid");
    }

    focusErrorsAfterRender.current = Object.keys(errors).length > 0;
    setFormErrors(errors);
    if (Object.keys(errors).length) focusFirstInvalidField(formRef.current, errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateContactForm()) return;

    setIsSubmitting(true);
    setSubmitError("");
    setSuccessMessage("");

    try {
      const response = await apiFetch("/inquiries", {
        method: "POST",
        body: JSON.stringify({
          type: "contact",
          ...formData,
        }),
      });
      const result = await readApiJson(
        response,
        t("contactSendFailure")
      );

      setSuccessMessage(result.message);
      setFormData({
        name: "",
        email: "",
        subject: "",
        message: "",
        website: "",
      });
    } catch (error) {
      if (Object.keys(error.fieldErrors || {}).length) {
        focusErrorsAfterRender.current = true;
        setFormErrors((current) => ({ ...current, ...error.fieldErrors }));
        focusFirstInvalidField(formRef.current, error.fieldErrors);
      }
      setSubmitError(
        getFriendlyErrorMessage(
          error,
          t("contactSendFailure")
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const queryCards = [
    {
      icon: Building2,
      title: t("corporateQueries"),
      desc: t("corporateQueriesDescription"),
      email: "corporate@kitchenjobs.in",
    },
    {
      icon: UsersRound,
      title: t("candidateSupport"),
      desc: t("candidateSupportDescription"),
      email: "support@kitchenjobs.in",
    },
    {
      icon: ShieldCheck,
      title: t("grievances"),
      desc: t("grievancesDescription"),
      email: "grievance@kitchenjobs.in",
    },
    {
      icon: BriefcaseBusiness,
      title: t("employerEnquiries"),
      desc: t("employerEnquiriesDescription"),
      email: "employers@kitchenjobs.in",
    },
  ];

  return (
    <main className="body-font bg-white text-[#111827]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-8 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#F97316] shadow-sm">
            <Sparkles size={14} />
            {t("contactKitchenJobs")}
          </span>

          <h1 className="heading-font mt-6 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            {t("contactHeroPrefix")} {" "}
            <span className="text-[#F97316]">{t("contactHeroAccent")}</span>
          </h1>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-gray-600 md:text-base">
            {t("contactHeroDescription")}
          </p>
        </div>
      </section>

      {/* Contact Content */}
      <section className="bg-[#FFFBF7] py-20">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
          {/* Left Query Cards */}
          <div className="space-y-5">
            {queryCards.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="group relative overflow-hidden rounded-3xl border border-orange-100 bg-white p-6 shadow-[0_10px_40px_rgba(249,115,22,0.06)] transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
                >
                  <div className="absolute left-0 top-0 h-full w-1.5 bg-[#F97316]" />

                  <div className="flex gap-5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                      <Icon size={21} />
                    </div>

                    <div>
                      <h3 className="heading-font text-lg font-bold">
                        {item.title}
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-gray-600">
                        {item.desc}
                      </p>

                      <a
                        href={`mailto:${item.email}`}
                        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#F97316] transition-all duration-300 group-hover:gap-3"
                      >
                        {item.email}
                        <ArrowRight size={16} />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Info Card */}
          <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_30px_90px_rgba(249,115,22,0.12)] md:p-8">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
              <Headphones size={26} />
            </div>

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              KitchenJobs.in
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-600">
              {t("contactSupportDescription")}
            </p>

            <div className="mt-8 space-y-5 rounded-3xl bg-[#FFF7ED] p-6">
              <div className="flex gap-4">
                <MapPin className="mt-1 shrink-0 text-[#F97316]" size={20} />
                <div>
                  <h4 className="heading-font font-bold">{t("officeAddress")}</h4>
                  <p className="mt-1 text-sm leading-7 text-gray-600">
                    199-A East Azad Nagar,
                    <br />
                    Street No-10, Delhi 110051,
                    <br />
                    {t("india")}
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <Phone className="mt-1 shrink-0 text-[#F97316]" size={20} />
                <div>
                  <h4 className="heading-font font-bold">{t("phone")}</h4>
                  <p className="mt-1 text-sm text-gray-600">+91 98765 43210</p>
                </div>
              </div>

              <div className="flex gap-4">
                <Mail className="mt-1 shrink-0 text-[#F97316]" size={20} />
                <div>
                  <h4 className="heading-font font-bold">{t("email")}</h4>
                  <p className="mt-1 text-sm text-gray-600">
                    support@kitchenjobs.in
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <Clock className="mt-1 shrink-0 text-[#F97316]" size={20} />
                <div>
                  <h4 className="heading-font font-bold">{t("workingHours")}</h4>
                  <p className="mt-1 text-sm text-gray-600">
                    {t("supportWorkingHours")}
                  </p>
                </div>
              </div>
            </div>
            <PlatformSocialLinks className="mt-8" />
          </div>
        </div>
      </section>

      {/* Form Section */}
      <section className="px-5 py-20 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-8 rounded-[2rem] border border-orange-100 bg-gradient-to-br from-[#FFF7ED] to-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10 lg:grid-cols-2">
          <div>
            <span className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#F97316] shadow-sm">
              {t("sendMessage")}
            </span>

            <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
              {t("needPersonalAssistance")}
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-600">
              {t("personalAssistanceDescription")}
            </p>

            <div className="mt-8 flex items-center gap-4 rounded-3xl bg-white p-5 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
                <MessageCircle size={22} />
              </div>
              <p className="text-sm leading-6 text-gray-600">
                {t("fasterResponseHint")}
              </p>
            </div>
          </div>

          <form ref={formRef} noValidate onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              name="website"
              value={formData.website}
              onChange={handleChange}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />
            <div>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder={t("yourName")}
                className={getInputClass("name")}
              />
              {formErrors.name && (
                <p className="mt-1 text-xs font-medium text-red-500">
                  {formErrors.name}
                </p>
              )}
            </div>

            <div>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder={t("emailAddress")}
                className={getInputClass("email")}
              />
              {formErrors.email && (
                <p className="mt-1 text-xs font-medium text-red-500">
                  {formErrors.email}
                </p>
              )}
            </div>

            <div>
              <input
                type="text"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                placeholder={t("subject")}
                className={getInputClass("subject")}
              />
              {formErrors.subject && (
                <p className="mt-1 text-xs font-medium text-red-500">
                  {formErrors.subject}
                </p>
              )}
            </div>

            <div>
              <textarea
                rows="5"
                name="message"
                value={formData.message}
                onChange={handleChange}
                placeholder={t("writeYourMessage")}
                className={`${getInputClass("message")} resize-none`}
              />
              {formErrors.message && (
                <p className="mt-1 text-xs font-medium text-red-500">
                  {formErrors.message}
                </p>
              )}
            </div>

            {successMessage && (
              <p className="rounded-2xl bg-green-50 px-5 py-3 text-xs font-semibold text-green-700">
                {successMessage}
              </p>
            )}
            {submitError && (
              <p className="rounded-2xl bg-red-50 px-5 py-3 text-xs font-semibold text-red-700">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F97316] px-6 py-4 text-sm font-bold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              {isSubmitting ? t("sending") : t("sendMessage")}
              <Send size={17} />
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}



