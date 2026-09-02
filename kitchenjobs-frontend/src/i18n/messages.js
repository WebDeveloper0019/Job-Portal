import { notFound } from "next/navigation";
import { defaultLocale, isLiveLocale } from "./localeRegistry";
import { messageLoaders } from "./messageLoaders.generated";
import { mergeMessages } from "./mergeMessages";

const readCatalogue = async (locale) => Object.assign({}, ...(await messageLoaders[locale]()).map((module) => module.default));

export async function loadMessages(locale) {
  if (!isLiveLocale(locale)) notFound();
  const english = await readCatalogue(defaultLocale);
  return locale === defaultLocale ? english : mergeMessages(english, await readCatalogue(locale));
}
