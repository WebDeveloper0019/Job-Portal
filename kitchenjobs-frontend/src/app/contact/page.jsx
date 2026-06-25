"use client";

import { useState } from "react";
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

const namePattern = /^[A-Za-z][A-Za-z\s.'-]{1,79}$/;
const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const subjectPattern = /^[A-Za-z0-9][A-Za-z0-9\s.,'()&/-]{4,119}$/;
const messagePattern = /^[\s\S]{20,1000}$/;
const inputClass =
  "w-full rounded-2xl border border-orange-100 bg-white px-5 py-4 text-sm outline-none transition-all duration-300 focus:border-[#F97316] focus:shadow-[0_0_0_4px_rgba(249,115,22,0.12)]";
const errorInputClass = "border-red-300 focus:border-red-500 focus:shadow-[0_0_0_4px_rgba(239,68,68,0.12)]";

export default function ContactUsPage() {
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
      errors.name = "Name is required.";
    } else if (!namePattern.test(name)) {
      errors.name =
        "Use 2-80 letters only. Spaces, apostrophes, dots and hyphens are allowed.";
    }

    if (!email) {
      errors.email = "Email is required.";
    } else if (!emailPattern.test(email)) {
      errors.email = "Enter a valid email address.";
    }

    if (!subject) {
      errors.subject = "Subject is required.";
    } else if (containsProhibitedFormContent(subject)) {
      errors.subject = "Links and HTML are not allowed.";
    } else if (!subjectPattern.test(subject)) {
      errors.subject = "Subject must be 5-120 characters and use safe punctuation.";
    }

    if (!message) {
      errors.message = "Message is required.";
    } else if (containsProhibitedFormContent(message)) {
      errors.message = "Links and HTML are not allowed.";
    } else if (!messagePattern.test(message)) {
      errors.message = "Message must be between 20 and 1000 characters.";
    }

    setFormErrors(errors);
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
        "We could not send your message. Please try again."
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
        setFormErrors((current) => ({ ...current, ...error.fieldErrors }));
      }
      setSubmitError(
        getFriendlyErrorMessage(
          error,
          "We could not send your message. Please try again."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const queryCards = [
    {
      icon: Building2,
      title: "Corporate Queries",
      desc: "For business partnerships, account support and corporate communication.",
      email: "corporate@kitchenjobs.in",
    },
    {
      icon: UsersRound,
      title: "Candidate Support",
      desc: "For job seeker help, profile issues, resume support and application queries.",
      email: "support@kitchenjobs.in",
    },
    {
      icon: ShieldCheck,
      title: "Grievances",
      desc: "For reporting fake jobs, suspicious employers or platform-related concerns.",
      email: "grievance@kitchenjobs.in",
    },
    {
      icon: BriefcaseBusiness,
      title: "Employer Enquiries",
      desc: "For hiring plans, job posting support and recruiter account assistance.",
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
            Contact KitchenJobs.in
          </span>

          <h1 className="heading-font mt-6 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            Get in touch with our{" "}
            <span className="text-[#F97316]">hospitality support team.</span>
          </h1>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-gray-600 md:text-base">
            Have a question about jobs, hiring, profiles or employer services?
            Our team is here to help candidates and hospitality businesses.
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
              Dummy company support office details for your hospitality job
              portal contact page.
            </p>

            <div className="mt-8 space-y-5 rounded-3xl bg-[#FFF7ED] p-6">
              <div className="flex gap-4">
                <MapPin className="mt-1 shrink-0 text-[#F97316]" size={20} />
                <div>
                  <h4 className="heading-font font-bold">Office Address</h4>
                  <p className="mt-1 text-sm leading-7 text-gray-600">
                    KitchenJobs Media Pvt. Ltd.
                    <br />
                    2nd Floor, Business Tower,
                    <br />
                    Sector 62, Noida,
                    <br />
                    Uttar Pradesh, India - 201301
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <Phone className="mt-1 shrink-0 text-[#F97316]" size={20} />
                <div>
                  <h4 className="heading-font font-bold">Phone</h4>
                  <p className="mt-1 text-sm text-gray-600">+91 98765 43210</p>
                </div>
              </div>

              <div className="flex gap-4">
                <Mail className="mt-1 shrink-0 text-[#F97316]" size={20} />
                <div>
                  <h4 className="heading-font font-bold">Email</h4>
                  <p className="mt-1 text-sm text-gray-600">
                    hello@kitchenjobs.in
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <Clock className="mt-1 shrink-0 text-[#F97316]" size={20} />
                <div>
                  <h4 className="heading-font font-bold">Working Hours</h4>
                  <p className="mt-1 text-sm text-gray-600">
                    Monday to Friday, 10:00 AM to 6:00 PM
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Form Section */}
      <section className="px-5 py-20 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-8 rounded-[2rem] border border-orange-100 bg-gradient-to-br from-[#FFF7ED] to-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10 lg:grid-cols-2">
          <div>
            <span className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#F97316] shadow-sm">
              Send Message
            </span>

            <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
              Need personal assistance?
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-600">
              Fill out the form and our team will contact you shortly. This is
              dummy text and can be replaced later with your real support copy.
            </p>

            <div className="mt-8 flex items-center gap-4 rounded-3xl bg-white p-5 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
                <MessageCircle size={22} />
              </div>
              <p className="text-sm leading-6 text-gray-600">
                For faster response, please mention whether you are a candidate
                or employer.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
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
                placeholder="Your Name"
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
                placeholder="Email Address"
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
                placeholder="Subject"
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
                placeholder="Write your message..."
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
              {isSubmitting ? "Sending..." : "Send Message"}
              <Send size={17} />
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
