import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import NavigationWrapper from "@/components/common/NavigationWrapper";
import CookieConsent from "@/components/privacy/CookieConsent";
import { LanguagePersistence, LocalizedSkipLink } from "@/i18n/useLanguage";
import FirstVisitLanguageDialog from "@/components/localization/FirstVisitLanguageDialog";
import IntlErrorHandling from "@/components/localization/IntlErrorHandling";
import KitchenJobsAssistant from "@/components/support/KitchenJobsAssistant";

// Root layouts persist across client navigation. The locale-bound template must
// receive the new catalogue when /en/... changes to /hi/... without a full reload.
export default async function Template({ children }) {
  const locale = await getLocale();
  const messages = await getMessages();
  return <NextIntlClientProvider key={locale} locale={locale} messages={messages} timeZone="Asia/Kolkata">
    <IntlErrorHandling>
      <>
        <LanguagePersistence />
        <LocalizedSkipLink />
        <FirstVisitLanguageDialog />
        <NavigationWrapper><div id="main-content" tabIndex={-1}>{children}</div></NavigationWrapper>
        <KitchenJobsAssistant />
        <CookieConsent />
      </>
    </IntlErrorHandling>
  </NextIntlClientProvider>;
}
