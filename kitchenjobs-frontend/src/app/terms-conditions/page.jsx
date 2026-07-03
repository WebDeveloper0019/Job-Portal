import {
  ShieldCheck,
  FileText,
  UserCheck,
  Lock,
  AlertTriangle,
  BriefcaseBusiness,
  Mail,
} from "lucide-react";

export default function TermsConditions() {
  const highlights = [
    {
      icon: UserCheck,
      title: "User Eligibility",
      text: "Users must be at least 18 years old and legally capable of entering into agreements.",
    },
    {
      icon: BriefcaseBusiness,
      title: "Platform Usage",
      text: "KitchenJobs.in serves as a platform connecting hospitality employers and job seekers.",
    },
    {
      icon: Lock,
      title: "Account Security",
      text: "Users are responsible for maintaining the confidentiality of their account credentials.",
    },
    {
      icon: ShieldCheck,
      title: "Policy Compliance",
      text: "All users must comply with platform policies and applicable laws while using our services.",
    },
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
            <ShieldCheck size={16} />
            Terms & Conditions
          </span>

          <h1 className="heading-font mt-6 text-4xl font-extrabold tracking-tight md:text-5xl">
            Terms & Conditions
          </h1>

          <p className="mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
            These Terms & Conditions govern your access to and use of
            KitchenJobs.in. By using our platform, you agree to follow the
            rules, responsibilities and policies outlined below.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          {/* Intro */}
          <div className="space-y-6 text-sm leading-8 text-gray-600 md:text-base">
            <p>
              Welcome to KitchenJobs.in. By accessing or using our website,
              services and platform, you agree to comply with these Terms &
              Conditions. Please read them carefully before using our services.
            </p>

            <p>
              These terms apply to all users including candidates, employers,
              recruiters and visitors who access or use the platform.
            </p>
          </div>

          {/* Highlight Cards */}
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {highlights.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="group rounded-3xl border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                    <Icon size={22} />
                  </div>

                  <h3 className="heading-font mt-5 text-xl font-bold">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Terms Sections */}
          <div className="mt-10 space-y-8">
            {[
              [
                "Eligibility",
                "Users must be at least 18 years old and legally capable of entering into binding agreements. By registering on KitchenJobs.in, you confirm that the information provided by you is accurate and complete.",
              ],
              [
                "User Accounts",
                "You are responsible for maintaining the confidentiality of your account credentials. Any activity performed through your account shall be considered your responsibility.",
              ],
              [
                "Job Applications",
                "Candidates may apply to jobs posted on the platform. KitchenJobs.in does not guarantee interviews, employment opportunities or job offers.",
              ],
              [
                "Employer Responsibilities",
                "Employers must post genuine job opportunities and provide accurate company information. Fraudulent, misleading or discriminatory job postings are strictly prohibited.",
              ],
              [
                "Prohibited Activities",
                "Users may not misuse the platform, upload harmful content, distribute spam, violate laws, attempt unauthorized access or interfere with website operations.",
              ],
              [
                "Intellectual Property",
                "All content, branding, logos, designs, graphics and software available on KitchenJobs.in remain the property of KitchenJobs.in and may not be copied without permission.",
              ],
              [
                "Limitation of Liability",
                "KitchenJobs.in acts solely as a platform connecting candidates and employers. We are not responsible for employment decisions, salary disputes or actions taken by third parties.",
              ],
              [
                "Account Suspension",
                "We reserve the right to suspend or terminate accounts that violate these Terms & Conditions or engage in activities harmful to the platform.",
              ],
              [
                "Changes to Terms",
                "KitchenJobs.in may modify these Terms & Conditions at any time. Continued use of the platform after changes are published constitutes acceptance of the revised terms.",
              ],
            ].map(([title, text]) => (
              <div
                key={title}
                className="rounded-3xl border border-orange-100 bg-[#FFFBF7] p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(249,115,22,0.1)]"
              >
                <h3 className="heading-font text-xl font-bold text-[#111827]">
                  {title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {text}
                </p>
              </div>
            ))}
          </div>

          {/* Warning Box */}
          <div className="mt-10 rounded-3xl border border-orange-200 bg-orange-50 p-6">
            <div className="flex items-start gap-4">
              <AlertTriangle
                className="mt-1 text-[#F97316]"
                size={24}
              />

              <div>
                <h3 className="heading-font text-lg font-bold">
                  Important Notice
                </h3>

                <p className="mt-2 text-sm leading-7 text-gray-600">
                  Violation of these Terms & Conditions may result in account
                  suspension, removal of content, restriction of access or
                  permanent termination from the platform.
                </p>
              </div>
            </div>
          </div>

          {/* Business Details */}
          <div className="mt-10 rounded-3xl border border-orange-100 bg-[#FFFBF7] p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
                <FileText size={22} />
              </div>

              <div>
                <h2 className="heading-font text-xl font-bold text-[#111827]">
                  Operator & Business Details
                </h2>

                <div className="mt-3 space-y-2 text-sm leading-7 text-gray-600">
                  <p>
                    KitchenJobs.in is operated by{" "}
                    <span className="font-semibold text-gray-800">
                      BRAND COEUS c/o Rajeev Goyal
                    </span>
                    .
                  </p>
                  <p>
                    Registered address: 199-A, East Azad Nagar, Street No. 10,
                    Delhi 110051, India.
                  </p>
                  <p>
                    GST:{" "}
                    <span className="font-semibold text-gray-800">
                      07AKJPG8100A3ZQ
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="mt-10 rounded-[2rem] bg-[#111827] p-8 text-white">
            <Mail className="text-[#F97316]" size={32} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              Contact Us
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-300">
              If you have any questions regarding these Terms & Conditions,
              please contact our support team.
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
