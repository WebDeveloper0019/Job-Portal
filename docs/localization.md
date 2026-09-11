# KitchenJobs localization

English (`en`) and Hindi (`hi`) are the only live product languages. The shared `config/locales.json` file is the canonical registry for routes, native labels, document language and direction, formatting tags, fallback rules, backend validation and translation workers. Generated frontend and backend adapters must match this registry.

## Frontend architecture

KitchenJobs uses `next-intl` for App Router server and client components, locale-aware routes, ICU messages and locale formatting. Messages are independent JSON catalogues in `kitchenjobs-frontend/src/messages/<locale>/`; UI components must not contain bilingual dictionaries or language-specific rendering branches. The former `CandidateLanguageProvider` and `candidatePageTranslations` catalogue have been removed. `src/i18n/useLanguage.jsx` is a thin convenience hook over `next-intl`, not a second translation store.

The locale decision order is URL locale, explicit saved choice, authenticated account preference, cookie, then English. The selector saves the explicit choice, updates the candidate account when authenticated and retains the current query string and fragment. English is the fallback for a missing Hindi message. Legacy `/hinglish/...` links redirect once to the equivalent `/en/...` route; Hinglish is not an active locale or selectable preference.

Run these release checks from `kitchenjobs-frontend`:

```text
npm run i18n:generate
npm run i18n:check
npm test
npm run lint
npm run build
```

`i18n:check` validates JSON and duplicate keys, namespace/key parity, ICU syntax and variables, generated registries, exactly two live locales, and prevents the removed component-level localization patterns from returning.

## Dynamic opportunity content and search

Recruiter-authored job and company-profile content remains canonical source data. Create and edit operations mark the Hindi `OpportunityTranslation` or `CompanyTranslation` record pending or outdated and enqueue bounded BullMQ work. The workers store source hashes and validate protected facts such as names, numbers, URLs and ordered options before publishing. Candidate reads never call the translation provider: they return stored Hindi content immediately and safely fall back to the canonical English source while a translation is unavailable.

Company translations expose a locale-specific display name (native-script transliteration) while retaining the canonical company name for identity, matching and URLs.

Search resolves English, Devanagari and reviewed transliterated aliases to a stable `canonicalRoleKey`; for example `Kitchen Assistant`, `रसोई सहायक` and `rasoi sahayak` match the same role without translating each query at request time.

To prepare existing data, first run each command without `--apply` and review the counts. Only run the apply form against the intended environment with a backup and the translation worker available:

```text
npm run migrate:candidate-locales
npm run migrate:opportunity-translations
npm run migrate:candidate-locales -- --apply
npm run migrate:opportunity-translations -- --apply
npm run migrate:company-translations
npm run migrate:company-translations -- --apply
```

The candidate migration maps unsupported historical preferences to English and records that confirmation is required. The opportunity migration queues existing jobs idempotently; it does not overwrite recruiter source fields.

## Notifications and provider templates

In-app notifications store an event code, message version, variables, locale and rendered snapshot. Current notifications render from versioned English/Hindi backend catalogues; historical snapshots remain readable after copy changes. Candidate application and interview email flows choose reviewed English or Hindi from `settings.uiLanguage`.

MSG91 WhatsApp uses the existing English template variable and an optional Hindi variable with `_HI`, such as `MSG91_WHATSAPP_APPLICATION_STATUS_TEMPLATE_HI`. If a reviewed Hindi provider template is unavailable, delivery deliberately falls back to English and records the actual locale in `DeliveryLog`. OTP delivery remains provider-template based and language-neutral until separate reviewed OTP templates are approved in MSG91.

## Adding a future language

1. Add it to `config/locales.json` with `status: "draft"`, a native label, BCP 47 tag, direction and fallback.
2. Generate adapters with `npm run i18n:generate`.
3. Add every message namespace, reviewed role/search aliases and provider templates.
4. Backfill stored opportunity translations and run automated plus mobile accessibility QA.
5. Obtain native-speaker review for authentication, consent, safety, payment and application flows.
6. Change the registry status to `live` only after every release gate passes.
