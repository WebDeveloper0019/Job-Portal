import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  accountStatusChangedEmail,
  applicationMilestoneEmail,
  applicationStatusEmail,
  applicationSubmittedEmail,
  interviewReminderEmail,
  interviewScheduledEmail,
  contactInquiryEmail,
  opportunityModerationEmail,
  planUpdatedEmail,
  recruiterVerificationApprovedEmail,
  recruiterVerificationRejectedEmail,
  refundStatusEmail,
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

test("candidate transactional emails render reviewed Hindi and preserve source names", () => {
  const common = { candidateName:"आशा", jobTitle:"Sous Chef", dashboardUrl:"https://kitchenjobs.in/hi/candidate/applications", locale:"hi" };
  const status = applicationStatusEmail({...common, status:"अगले चरण के लिए चुना गया", note:"<b>Bring documents</b>"});
  const submitted = applicationSubmittedEmail({name:"आशा",jobTitle:"Sous Chef",companyName:"ABC Kitchens",jobUrl:"https://kitchenjobs.in/hi/jobs/chef",locale:"hi"});
  const interview = interviewScheduledEmail({...common,interview:{mode:"online",scheduledAt:"2026-09-01T04:30:00Z"}});
  const reminder = interviewReminderEmail({...common,interview:{mode:"phone",scheduledAt:"2026-09-01T04:30:00Z"}});
  for (const html of [status, submitted, interview, reminder]) {
    assert.match(html, /[\u0900-\u097f]/);
    assert.match(html, /Sous Chef/);
    assert.doesNotMatch(html, /undefined|Invalid Date/);
  }
  assert.doesNotMatch(status, /<b>Bring documents<\/b>/);
  assert.match(submitted, /ABC Kitchens/);
  assert.match(interview, /hi\/candidate\/applications/);
});

test("application milestone email summarizes bulk applications", () => {
  const html = applicationMilestoneEmail({
    recruiterName: "Riya",
    jobTitle: "Commis Chef",
    applicationCount: 20,
    dashboardUrl: "https://kitchenjobs.in/recruiter/dashboard/job-id",
  });

  assert.match(html, /20 applications received for Commis Chef/);
  assert.match(html, /avoid emailing you for every single application/);
  assert.match(html, /View applications/);
});

test("recruiter verification emails render safely", () => {
  const approved = recruiterVerificationApprovedEmail({
    name: "Riya",
    companyName: "Kitchen Crew",
    dashboardUrl: "https://kitchenjobs.in/recruiter/dashboard",
  });
  const rejected = recruiterVerificationRejectedEmail({
    name: "Riya",
    companyName: "Kitchen Crew",
    reason: "<b>GST document is unclear</b>",
    onboardingUrl: "https://kitchenjobs.in/recruiter/onboarding",
  });

  assert.match(approved, /Your recruiter account is verified/);
  assert.match(approved, /Open recruiter dashboard/);
  assert.match(rejected, /Your recruiter verification needs changes/);
  assert.doesNotMatch(rejected, /<b>GST document is unclear<\/b>/);
  assert.match(rejected, /&lt;b&gt;GST document is unclear&lt;\/b&gt;/);
});

test("important transactional emails render status and escape notes", () => {
  const moderation = opportunityModerationEmail({
    recruiterName: "Riya",
    jobTitle: "Commis Chef",
    status: "needs_changes",
    note: "<script>fix salary</script>",
    dashboardUrl: "https://kitchenjobs.in/recruiter/dashboard",
  });
  const account = accountStatusChangedEmail({
    name: "Riya",
    status: "blocked",
  });
  const plan = planUpdatedEmail({
    name: "Asha",
    accountType: "candidate",
    planName: "premium",
    expiresAt: "2026-09-10T00:00:00.000Z",
  });
  const refund = refundStatusEmail({
    name: "Asha",
    accountType: "candidate",
    planName: "premium",
    amount: 999,
    status: "rejected",
    note: "<b>Outside refund window</b>",
  });

  assert.match(moderation, /Commis Chef needs changes/);
  assert.doesNotMatch(moderation, /<script>fix salary<\/script>/);
  assert.match(moderation, /&lt;script&gt;fix salary&lt;\/script&gt;/);
  assert.match(account, /account has been blocked/);
  assert.match(plan, /candidate plan has been updated/);
  assert.match(refund, /refund request is rejected/);
  assert.doesNotMatch(refund, /<b>Outside refund window<\/b>/);
  assert.match(refund, /&lt;b&gt;Outside refund window&lt;\/b&gt;/);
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

test("admin enquiry replies retain an immutable communication history", async () => {
  const [model, controller, detailPage] = await Promise.all([
    read("../models/Inquiry.js"),
    read("../controllers/adminController.js"),
    read("../../kitchenjobs-frontend/src/app/kj-ops-console/support/enquiries/[id]/page.jsx"),
  ]);

  assert.match(model, /providerMessageId/);
  assert.match(model, /deliveryStatus/);
  assert.match(controller, /recipient: inquiry\.email/);
  assert.match(controller, /providerMessageId: emailResult\?\.id/);
  assert.match(controller, /populate\("replies\.sentBy"/);
  assert.match(detailPage, /Communication History/);
  assert.match(detailPage, /Email sent to \{item\.recipient \|\| enquiry\.email\}/);
  assert.match(detailPage, /\{item\.message\}/);
  assert.match(detailPage, /Accepted by email provider/);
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
