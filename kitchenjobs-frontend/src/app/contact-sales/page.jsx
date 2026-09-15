"use client";

import { useTranslations } from "next-intl";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Headphones,
  Mail,
  MessageSquare,
  Phone,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import { containsProhibitedFormContent } from "@/lib/formSecurity";

export default function ContactSalesPage() {
  const t = useTranslations("publicPages");
  const ui = useTranslations("ui");
  const [formData, setFormData] = useState({
    name: "",
    companyName: "",
    email: "",
    phone: "",
    hiringRequirement: "Restaurant Hiring",
    message: "",
    website: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
    setFeedback({ type: "", message: "" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setFeedback({ type: "", message: "" });

    try {
      if (
        containsProhibitedFormContent(formData.companyName) ||
        containsProhibitedFormContent(formData.message)
      ) {
        throw new Error(ui("contactUnsafeContent"));
      }

      const response = await apiFetch("/inquiries", {
        method: "POST",
        body: JSON.stringify({
          type: "sales",
          ...formData,
        }),
      });
      const result = await readApiJson(
        response,
        t("contact_sales_427f53cf2a")
      );

      setFeedback({ type: "success", message: result.message });
      setFormData({
        name: "",
        companyName: "",
        email: "",
        phone: "",
        hiringRequirement: "Restaurant Hiring",
        message: "",
        website: "",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: getFriendlyErrorMessage(
          error,
          t("contact_sales_427f53cf2a")
        ),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const benefits = [
    t("contact_sales_5920a342f3"),
    t("contact_sales_ec605e8c18"),
    t("contact_sales_a334abbfa0"),
    t("contact_sales_6ab40b53fa"),
    t("contact_sales_9afbd28eba"),
    t("contact_sales_0fdb0bf4f9"),
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
            <Sparkles size={16} />
            {t("contact_sales_484aa05390")}</span>

          <h1 className="heading-font mt-6 max-w-4xl text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
            {t("contact_sales_f129ccf90c")}<span className="text-[#F97316]"> {t("contact_sales_70eb082e75")}</span>
          </h1>

          <p className="mt-6 max-w-3xl text-sm leading-8 text-gray-600 md:text-base">
            {t("contact_sales_f7ab9542a5")}</p>
        </div>
      </section>

      {/* Contact Section */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_420px]">
          {/* Form */}
          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
            <div>
              <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
                {t("contact_sales_4bd29c10ac")}</span>

              <h2 className="heading-font mt-5 text-3xl font-extrabold">
                {t("contact_sales_a2e571a10d")}</h2>

              <p className="mt-3 text-sm leading-7 text-gray-600">
                {t("contact_sales_43f85859df")}</p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="mt-10 grid gap-5 md:grid-cols-2"
            >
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
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  {t("contact_sales_8e00cdf71f")}</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder={t("contact_sales_ef61a579c9")}
                  className="w-full rounded-2xl border border-orange-100 bg-[#FFFBF7] px-4 py-3 outline-none transition-all focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  {t("contact_sales_b483622462")}</label>
                <input
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  required
                  maxLength={160}
                  placeholder={t("contact_sales_40c8ea92db")}
                  className="w-full rounded-2xl border border-orange-100 bg-[#FFFBF7] px-4 py-3 outline-none transition-all focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  {t("contact_sales_8f7e196a65")}</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  maxLength={160}
                  placeholder={t("contact_sales_652740e1be")}
                  className="w-full rounded-2xl border border-orange-100 bg-[#FFFBF7] px-4 py-3 outline-none transition-all focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  {t("contact_sales_72dba9aeed")}</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  maxLength={20}
                  placeholder="+91 9876543210"
                  className="w-full rounded-2xl border border-orange-100 bg-[#FFFBF7] px-4 py-3 outline-none transition-all focus:border-[#F97316]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  {t("contact_sales_c7b488a085")}</label>

                <select
                  name="hiringRequirement"
                  value={formData.hiringRequirement}
                  onChange={handleChange}
                  className="w-full rounded-2xl border border-orange-100 bg-[#FFFBF7] px-4 py-3 outline-none transition-all focus:border-[#F97316]"
                >
                  <option value="Restaurant Hiring">{t("contact_sales_5f84817b36")}</option>
                  <option value="Hotel Hiring">{t("contact_sales_efe45b8a31")}</option>
                  <option value="Cafe Hiring">{t("contact_sales_e87c01c0ce")}</option>
                  <option value="Cloud Kitchen Hiring">{t("contact_sales_7cfb9bb7a2")}</option>
                  <option value="Bulk Hiring">{t("contact_sales_7e505d45ce")}</option>
                  <option value="Other">{t("contact_sales_e6b3379326")}</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  {t("contact_sales_2f77668a9d")}</label>

                <textarea
                  rows="5"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  minLength={20}
                  maxLength={2000}
                  placeholder={t("contact_sales_8c59bcbc83")}
                  className="w-full rounded-2xl border border-orange-100 bg-[#FFFBF7] px-4 py-3 outline-none transition-all focus:border-[#F97316]"
                />
              </div>

              <div className="md:col-span-2">
                {feedback.message && (
                  <p
                    className={`mb-4 rounded-2xl px-5 py-3 text-sm font-semibold ${
                      feedback.type === "success"
                        ? "bg-green-50 text-green-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {feedback.message}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-8 py-4 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600 hover:shadow-[0_20px_50px_rgba(249,115,22,0.3)]"
                >
                  {isSubmitting ? ui("sending") : ui("contactSales")}
                  <ArrowRight size={16} />
                </button>
              </div>
            </form>
          </div>

          {/* Right Side */}
          <div className="space-y-6">
            <div className="rounded-[2rem] bg-[#111827] p-8 text-white shadow-[0_30px_80px_rgba(17,24,39,0.18)]">
              <Headphones className="text-[#F97316]" size={38} />

              <h3 className="heading-font mt-5 text-2xl font-extrabold">
                {t("contact_sales_c8262f3fe4")}</h3>

              <p className="mt-3 text-sm leading-7 text-gray-300">
                {t("contact_sales_11929d2ecb")}</p>

              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-3">
                  <Mail className="text-[#F97316]" size={18} />
                  {t("contact_sales_382350b316")}</div>

                <div className="flex items-center gap-3">
                  <Phone className="text-[#F97316]" size={18} />
                  {t("contact_sales_0829b2bc41")}</div>

                <div className="flex items-center gap-3">
                  <MessageSquare className="text-[#F97316]" size={18} />
                  {t("contact_sales_fadf80ee25")}</div>
              </div>
            </div>

            <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
              <UsersRound className="text-[#F97316]" size={34} />

              <h3 className="heading-font mt-5 text-2xl font-extrabold">
                {t("contact_sales_3c0ea9cc3f")}</h3>

              <div className="mt-6 space-y-3">
                {benefits.map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 text-sm font-medium text-gray-700"
                  >
                    <CheckCircle2
                      size={18}
                      className="text-[#F97316]"
                    />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[2rem] border border-orange-100 bg-gradient-to-br from-orange-50 to-white p-8">
              <Building2 className="text-[#F97316]" size={34} />

              <h3 className="heading-font mt-5 text-xl font-extrabold">
                {t("contact_sales_7e505d45ce")}</h3>

              <p className="mt-3 text-sm leading-7 text-gray-600">
                {t("contact_sales_34b22d7e5b")}</p>

              <div className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#F97316]">
                {t("contact_sales_8d8cd546b5")}<ArrowRight size={15} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <ShieldCheck className="mx-auto" size={40} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            {t("contact_sales_0bce28ff65")}</h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            {t("contact_sales_70ef007f71")}</p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/recruiter"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              {t("contact_sales_362f9728eb")}</Link>

            <Link
              href="/hiring-solutions"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              {t("contact_sales_63b2ad5261")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
