import { ShieldCheck, FileText, Lock, UserCheck, Cookie, Mail } from "lucide-react";

export default function PrivacyPolicy() {
  const sections = [
    {
      icon: FileText,
      title: "Information We Collect",
      text: "We may collect basic personal details such as name, email, phone number, profile information, resume details, job preferences and employer information when you use KitchenJobs.in.",
    },
    {
      icon: UserCheck,
      title: "How We Use Your Information",
      text: "Your information is used to create your account, improve job recommendations, connect candidates with employers, process applications and improve our services.",
    },
    {
      icon: Lock,
      title: "Data Protection",
      text: "We follow reasonable security practices to protect your personal data from unauthorized access, misuse, disclosure or alteration.",
    },
    {
      icon: Cookie,
      title: "Cookies",
      text: "We may use cookies to improve browsing experience, remember preferences, analyze traffic and make our platform more useful for users.",
    },
    {
      icon: UserCheck,
      title: "AI-assisted tools",
      text: "AI resume and career tools are optional and use Google Gemini only after a separate, versioned opt-in. Depending on the requested tool, we send submitted role, goal or job details and relevant headline, city, skills, languages, experience, education or resume text. Direct contact fields and common contact or identity-number patterns are removed before sending.",
    },
    {
      icon: Lock,
      title: "Retention and deletion",
      text: "Account deletion has a 30-day recovery period. After that period, profile data and stored files are erased or anonymized. Terminal application snapshots are anonymized after the configured retention period, while invoices and tax records are retained where applicable law requires it.",
    },
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8">
          {/* <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#F97316] shadow-sm">
            <ShieldCheck size={14} />
            Privacy & Data Protection
          </span> */}
          <span className="inline-flex gap-1 bg-white items-center px-3 py-1 rounded-full text-sm text-orange-500 font-semibold shadow-sm">
              <ShieldCheck size={14} />
            Privacy & Data Protection

          </span>

          <h1 className="heading-font mt-6 text-4xl font-extrabold tracking-tight md:text-5xl">
            Privacy Policy
          </h1>

          <p className="mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
            This Privacy Policy explains how KitchenJobs.in collects, uses,
            stores and protects your information when you access our website,
            create an account, apply for jobs or use employer services.
          </p>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
            Last updated: 17 July 2026
          </p>

         
        </div>
      </section>

      {/* Content */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          <div className="space-y-6 text-sm leading-8 text-gray-600 md:text-base">
            <p>
              KitchenJobs.in respects the privacy of its users and is committed
              to protecting personal information shared by candidates,
              employers and visitors. By using our website and services, you
              agree to the collection and use of information in accordance with
              this Privacy Policy.
            </p>

            <p>
              This policy applies to all users who access, browse, register,
              post jobs, apply for jobs or interact with any feature available
              on KitchenJobs.in.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {sections.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="group rounded-3xl border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
                >
                  <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                    <Icon size={22} />
                  </div>

                  <h2 className="heading-font mt-5 text-xl font-bold">
                    {item.title}
                  </h2>

                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 space-y-8">
            {[
              [
                "Information Shared by Users",
                "Candidates may provide resume details, work experience, skills, education, location, profile photo and contact information. Employers may provide company name, contact details, job details and hiring requirements.",
              ],
              [
                "Information Automatically Collected",
                "We may automatically collect browser type, device information, IP address, pages visited, time spent on the website and other usage data to improve platform performance and user experience.",
              ],
              [
                "Sharing of Information",
                "Candidate information may be shared with employers when applying for jobs or when profile visibility is enabled. Service providers may process limited data for hosting, payments, communications, fraud prevention and optional AI tools under our instructions. We do not sell personal information.",
              ],
              [
                "AI Processing Choice",
                "Candidate AI tools send the minimum relevant data to Google Gemini solely to generate the draft or guidance requested by the candidate. KitchenJobs requires a paid Gemini API service, and Google states that paid-service prompts and responses are not used to improve its products. Requests explicitly set store: false to disable optional Gemini request logging for that call. Google may separately retain prompts, context and outputs for up to 55 days for abuse monitoring. You may decline or withdraw consent in candidate settings; withdrawal blocks future AI calls but cannot undo processing already completed. AI usage is limited by plan, and failed provider calls do not consume the monthly allowance.",
              ],
              [
                "Retention Schedule",
                "Notifications and completed job-alert activity are normally removed after 180 days. Personal details in rejected or withdrawn applications are anonymized after 365 days. Account profile data is erased or anonymized after the 30-day deletion recovery period. Tax invoices, payment records, dispute records and fraud-prevention evidence may be retained longer where law requires; GST records can require retention for 72 months from the relevant annual-return due date.",
              ],
              [
                "User Rights and Control",
                "Users may access and correct profile information, change communication and AI consent, make profiles private, download invoices, and schedule account deletion in their dashboard. Privacy requests and grievances may also be sent to support. A recruiter who owns a workspace with other active members must transfer ownership before deleting the recruiter account.",
              ],
              [
                "Security and Incident Response",
                "We use signed session cookies, CSRF protection, rate limiting, access controls, audit records and encrypted transport. If a personal-data incident requires user notification under applicable law, affected users will be contacted using the registered details.",
              ],
              [
                "Policy Updates",
                "KitchenJobs.in may update this Privacy Policy from time to time. Updated changes will be posted on this page with the revised review date.",
              ],
            ].map(([title, text]) => (
              <div
                key={title}
                className="rounded-3xl border border-orange-100 bg-[#FFFBF7] p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(249,115,22,0.1)]"
              >
                <h3 className="heading-font text-xl font-bold text-[#111827]">
                  {title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-gray-600">{text}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-3xl border border-violet-100 bg-violet-50 p-6 text-sm leading-7 text-violet-950">
            Google processes Gemini API requests under the{" "}
            <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="font-bold underline">Gemini API Additional Terms</a>
            , its{" "}
            <a href="https://ai.google.dev/gemini-api/docs/usage-policies" target="_blank" rel="noreferrer" className="font-bold underline">abuse-monitoring policy</a>
            {" "}and the{" "}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className="font-bold underline">Google Privacy Policy</a>.
          </div>

          <div className="mt-10 rounded-[2rem] bg-[#111827] p-8 text-white">
            <Mail className="text-[#F97316]" size={32} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              Contact Us
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-300">
              For privacy related questions, data correction or removal
              requests, please contact the KitchenJobs.in support team.
            </p>

            <p className="mt-3 text-xs leading-6 text-gray-400">
              Our privacy program follows the applicable rollout of India&apos;s Digital Personal Data Protection Act, 2023 and Digital Personal Data Protection Rules, 2025. Tax-record retention is governed separately by applicable GST and accounting requirements.
            </p>

            <a
              href="mailto:support@kitchenjobs.in"
              className="mt-5 inline-flex rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              support@kitchenjobs.in
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
