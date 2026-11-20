const FINDINGS = Object.freeze([
  {
    code: "payment_request",
    severity: "critical",
    score: 6,
    label: "Requests money, a deposit or a registration/training fee",
    pattern: /\b(?:pay|payment|deposit|fee|fees|charge|registration|training|uniform|security)\b[\s\S]{0,45}\b(?:₹|rs\.?|inr|rupees?|money|amount|upi|bank|wallet)\b|\b(?:₹|rs\.?|inr)\s*\d+[\s\S]{0,45}\b(?:fee|deposit|registration|training|uniform)\b/iu,
  },
  {
    code: "financial_credentials",
    severity: "critical",
    score: 7,
    label: "Requests private payment or authentication credentials",
    pattern: /\b(?:otp|one[ -]?time password|cvv|card pin|upi pin|bank password|netbanking password)\b/iu,
  },
  {
    code: "external_payment_link",
    severity: "critical",
    score: 6,
    label: "Contains an external payment link",
    pattern: /https?:\/\/(?:paytm|phonepe|gpay|googlepay|razorpay|cashfree|paypal|bit\.ly|tinyurl)\b/iu,
  },
  {
    code: "whatsapp_only",
    severity: "high",
    score: 3,
    label: "Directs applicants to WhatsApp-only hiring",
    pattern: /\b(?:whats?app only|only whats?app|contact on whats?app|message on whats?app)\b/iu,
  },
  {
    code: "unverified_guarantee",
    severity: "medium",
    score: 2,
    label: "Uses guaranteed-selection or guaranteed-income language",
    pattern: /\b(?:100%\s*(?:job|selection|guarantee)|guaranteed\s*(?:job|selection|income)|no interview required)\b/iu,
  },
  {
    code: "off_platform_contact",
    severity: "medium",
    score: 2,
    label: "Contains contact details inside the listing text",
    pattern: /(?:\+?91[\s-]?)?[6-9]\d{9}|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/iu,
  },
]);

const collectText = (job = {}) => [
  job.title,
  job.description,
  ...(job.responsibilities || []),
  ...(job.requirements || []),
  ...(job.benefits || []),
].filter(Boolean).join("\n").slice(0, 20_000);

const normalizedMonthlySalary = (salary = {}) => {
  const amount = Number(salary.max || salary.min || 0);
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (salary.period === "yearly") return amount / 12;
  if (salary.period === "daily") return amount * 26;
  if (salary.period === "hourly") return amount * 208;
  return amount;
};

export const assessJobRisk = (job = {}, context = {}) => {
  const text = collectText(job);
  const findings = FINDINGS.filter((finding) => finding.pattern.test(text)).map(
    ({ pattern: _pattern, ...finding }) => finding
  );

  const monthlySalary = normalizedMonthlySalary(job.salary);
  if (monthlySalary >= 250_000) {
    findings.push({
      code: "unusually_high_salary",
      severity: "high",
      score: 3,
      label: "Salary is unusually high and needs human verification",
    });
  }
  if (context.duplicateRecently) {
    findings.push({
      code: "recent_duplicate",
      severity: "high",
      score: 4,
      label: "A matching listing was posted recently by this company",
    });
  }
  if (Number(context.recentPostingCount || 0) >= 20) {
    findings.push({
      code: "high_posting_frequency",
      severity: "high",
      score: 4,
      label: "This company submitted an unusually high number of listings recently",
    });
  }

  const score = Math.min(findings.reduce((total, finding) => total + finding.score, 0), 20);
  const hasCritical = findings.some((finding) => finding.severity === "critical");
  const level = hasCritical || score >= 7 ? "critical" : score >= 4 ? "high" : score >= 2 ? "medium" : "low";

  return {
    score,
    level,
    requiresReview: hasCritical || score >= 4,
    findings: findings.map(({ score: _score, ...finding }) => finding),
    assessedAt: new Date(),
    version: 1,
  };
};

export const normalizeReportText = (value, maxLength = 2000) =>
  String(value || "").replace(/\s+/g, " ").trim().slice(0, maxLength);

export const REPORT_CATEGORIES = Object.freeze([
  "payment_request",
  "fake_job",
  "fake_profile",
  "misleading_salary",
  "harassment",
  "suspicious_contact",
  "job_unavailable",
  "spam",
  "other",
]);

export const ENFORCEMENT_ACTIONS = Object.freeze([
  "none",
  "warning",
  "hide_job",
  "suspend_posting",
  "temporary_block",
  "permanent_block",
  "escalate",
]);
