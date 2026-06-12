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
                "Candidate information may be shared with employers when applying for jobs or when profile visibility is enabled. We do not sell personal information to third parties.",
              ],
              [
                "User Control",
                "Users may update, correct or request removal of their information by contacting us. Certain information may be retained where required for legal, security or operational reasons.",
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

          <div className="mt-10 rounded-[2rem] bg-[#111827] p-8 text-white">
            <Mail className="text-[#F97316]" size={32} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              Contact Us
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-300">
              For privacy related questions, data correction or removal
              requests, please contact the KitchenJobs.in support team.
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