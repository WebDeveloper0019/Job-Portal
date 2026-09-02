import { createTranslator } from "next-intl";
import { messageCatalogues } from "./messageCatalogues.generated.js";
import { normalizeLocale, defaultLocale } from "./localeRegistry.js";
import { mergeMessages } from "./mergeMessages.js";

const translators = new Map();
// For pure voice/parser helpers outside React. Uses the same next-intl ICU engine
// and locale catalogues as Server and Client Components, not another i18n system.
export function translateMessage(locale, key, values) {
  const safeLocale = normalizeLocale(locale);
  if (!translators.has(safeLocale)) translators.set(safeLocale, createTranslator({
    locale: safeLocale,
    messages: mergeMessages(messageCatalogues[defaultLocale], messageCatalogues[safeLocale]),
    onError: (error) => console.warn("[i18n]", error.message),
    getMessageFallback: () => "",
  }));
  return translators.get(safeLocale)(key, values);
}
