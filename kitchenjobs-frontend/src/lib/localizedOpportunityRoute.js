import {
  getCandidateLocaleFromPathname,
  stripExperienceLocale,
} from "./candidateLocale.js";
import { isPrettyInternshipFilterPath } from "./internshipFilterUrl.js";
import { isPrettyJobFilterPath } from "./jobFilterUrl.js";

export const resolveLocalizedOpportunityRoute = (pathname = "") => {
  const locale = getCandidateLocaleFromPathname(pathname);
  if (!locale) return null;

  const unlocalizedPath = stripExperienceLocale(pathname);
  const isPrettyJobPath = isPrettyJobFilterPath(unlocalizedPath);
  const isPrettyInternshipPath =
    isPrettyInternshipFilterPath(unlocalizedPath);

  return {
    locale,
    pathname: isPrettyInternshipPath
      ? "/internships"
      : isPrettyJobPath
        ? "/jobs"
        : unlocalizedPath,
    prettyPath:
      isPrettyJobPath || isPrettyInternshipPath ? unlocalizedPath : "",
  };
};
