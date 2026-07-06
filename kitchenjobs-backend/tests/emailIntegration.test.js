import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  applicationStatusEmail,
  contactInquiryEmail,
} from "../utils/emailTemplates.js";
import { validateInquiry } from "../utils/inquiryValidation.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("email templates escape untrusted form content", () => {
  const html = contactInquiryEmail({
    type: "contact",
    name: "<script>alert(1)</script>",
    email: "person@example.com",
    subject: "Need support",
    message: "<img src=x onerror=alert(1)>",
  });

  assert.doesNotMatch(html, /<script>|<img src=x/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
});

test("application status email renders status and safely escapes notes", () => {
  const html = applicationStatusEmail({
    candidateName: "Asha",
    jobTitle: "Sous Chef",
    status: "Shortlisted",
    note: "<b>Bring documents</b>",
  });

  assert.match(html, /Shortlisted/);
  assert.doesNotMatch(html, /<b>Bring documents<\/b>/);
  assert.match(html, /&lt;b&gt;Bring documents&lt;\/b&gt;/);
});

test("email layout does not render a logo image", () => {
  const previousLogoUrl = process.env.EMAIL_LOGO_URL;
  process.env.EMAIL_LOGO_URL =
    "https://kitchenjobs.in/images/logo/logo-icon.svg";

  const html = contactInquiryEmail({
    type: "contact",
    name: "Asha",
    email: "asha@example.com",
    subject: "Candidate support",
    message: "I need assistance with my candidate profile details.",
  });

  assert.doesNotMatch(html, /logo-icon\.svg/);
  assert.doesNotMatch(html, /<img\b/i);
  assert.match(html, /KitchenJobs<span style="color:#f97316">\.in<\/span>/);

  if (previousLogoUrl === undefined) delete process.env.EMAIL_LOGO_URL;
  else process.env.EMAIL_LOGO_URL = previousLogoUrl;
});

test("forms use the protected inquiry API and backend uses Resend", async () => {
  const [contact, sales, mailer, app] = await Promise.all([
    read("../../kitchenjobs-frontend/src/app/contact/page.jsx"),
    read("../../kitchenjobs-frontend/src/app/contact-sales/page.jsx"),
    read("../utils/sendEmail.js"),
    read("../app.js"),
  ]);

  assert.match(contact, /apiFetch\("\/inquiries"/);
  assert.match(sales, /apiFetch\("\/inquiries"/);
  assert.match(mailer, /new Resend/);
  assert.match(app, /"\/api\/v1\/inquiries"/);
});

test("inquiry validation rejects links, HTML and header injection", () => {
  const base = {
    type: "contact",
    name: "John Smith",
    email: "john@example.com",
    subject: "Candidate account support",
    message: "I need help updating details on my candidate account.",
    website: "",
  };

  assert.throws(
    () =>
      validateInquiry({
        ...base,
        message: "Please visit https://malicious.example.com for details.",
      }),
    /Links are not allowed/
  );
  assert.throws(
    () =>
      validateInquiry({
        ...base,
        message: "<script>alert('xss')</script> I need account support.",
      }),
    /unsupported content/
  );
  assert.throws(
    () =>
      validateInquiry({
        ...base,
        subject: "Support\r\nBcc: attacker@example.com",
      }),
    /unsupported content/
  );
});

test("sales inquiry accepts only known options and valid field formats", () => {
  const valid = validateInquiry({
    type: "sales",
    name: "Asha Patel",
    email: "asha@example.com",
    companyName: "Asha Hotels & Resorts",
    phone: "+91 98765 43210",
    hiringRequirement: "Hotel Hiring",
    message:
      "We need assistance hiring chefs and service staff for our new property.",
    website: "",
  });

  assert.equal(valid.companyName, "Asha Hotels & Resorts");
  assert.throws(
    () =>
      validateInquiry({
        ...valid,
        hiringRequirement: "Free premium account",
      }),
    /valid hiring requirement/
  );
  assert.throws(
    () => validateInquiry({ ...valid, website: "spam-bot-value" }),
    /Unable to submit/
  );
});
