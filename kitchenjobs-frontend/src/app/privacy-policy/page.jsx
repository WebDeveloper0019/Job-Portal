import { getTranslations } from "next-intl/server";
import { ShieldCheck, FileText, Lock, UserCheck, Cookie, Mail } from "lucide-react";

export default async function PrivacyPolicy() {
  const t = await getTranslations("publicPages");
  const sections = [
    {
      icon: FileText,
      title: t("privacy_policy_a554871597"),
      text: t("privacy_policy_ea98182fa8"),
    },
    {
      icon: UserCheck,
      title: t("privacy_policy_9785e8770f"),
      text: t("privacy_policy_c2b6793ce0"),
    },
    {
      icon: Lock,
      title: t("privacy_policy_3e7136588a"),
      text: t("privacy_policy_dc573c1ee1"),
    },
    {
      icon: Cookie,
      title: t("privacy_policy_141395eb35"),
      text: t("privacy_policy_90e05370b0"),
    },
    {
      icon: UserCheck,
      title: t("privacy_policy_e4559c8517"),
      text: t("privacy_policy_14b304dd48"),
    },
    {
      icon: Lock,
      title: t("privacy_policy_48d7f6f516"),
      text: t("privacy_policy_77fb5bc465"),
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
            {t("privacy_policy_3492f8d187")}</span>

          <h1 className="heading-font mt-6 text-4xl font-extrabold tracking-tight md:text-5xl">
            {t("privacy_policy_506ff39462")}</h1>

          <p className="mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
            {t("privacy_policy_b58df3c365")}</p>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
            {t("privacy_policy_d491a7552a")}</p>

         
        </div>
      </section>

      {/* Content */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          <div className="space-y-6 text-sm leading-8 text-gray-600 md:text-base">
            <p>
              {t("privacy_policy_b86298c994")}</p>

            <p>
              {t("privacy_policy_cf5cf7bf0b")}</p>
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
                t("privacy_policy_b0ca615b04"),
                t("privacy_policy_a81292b2d4"),
              ],
              [
                t("privacy_policy_358fe91930"),
                t("privacy_policy_1d71cec261"),
              ],
              [
                t("privacy_policy_174e688a5c"),
                t("privacy_policy_8481637c2f"),
              ],
              [
                t("privacy_policy_994624d30d"),
                t("privacy_policy_6e7f5f7936"),
              ],
              [
                t("privacy_policy_59b64f4790"),
                t("privacy_policy_b8ccdb8811"),
              ],
              [
                t("privacy_policy_1080b9fe3b"),
                t("privacy_policy_5ac9382bbb"),
              ],
              [
                t("privacy_policy_67a82d9ab1"),
                t("privacy_policy_8fd14770d8"),
              ],
              [
                t("privacy_policy_816f7977fb"),
                t("privacy_policy_6d63840e54"),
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
            {t("privacy_policy_40f3bbbd99")}{" "}
            <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="font-bold underline">{t("privacy_policy_3cf3526bcc")}</a>
            {t("privacy_policy_af64fa1e3a")}{" "}
            <a href="https://ai.google.dev/gemini-api/docs/usage-policies" target="_blank" rel="noreferrer" className="font-bold underline">{t("privacy_policy_3c907c426b")}</a>
            {" "}{t("privacy_policy_44359e2149")}{" "}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className="font-bold underline">{t("privacy_policy_3699afae55")}</a>.
          </div>

          <div className="mt-10 rounded-[2rem] bg-[#111827] p-8 text-white">
            <Mail className="text-[#F97316]" size={32} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              {t("privacy_policy_98b67063cf")}</h2>

            <p className="mt-3 text-sm leading-7 text-gray-300">
              {t("privacy_policy_e23eae1f2a")}</p>

            <p className="mt-3 text-xs leading-6 text-gray-400">
              {t("privacy_policy_5345281408")}</p>

            <a
              href="mailto:support@kitchenjobs.in"
              className="mt-5 inline-flex rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              {t("privacy_policy_4e1e1e7616")}</a>
          </div>
        </div>
      </section>
    </main>
  );
}
