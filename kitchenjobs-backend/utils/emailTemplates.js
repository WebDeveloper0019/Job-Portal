const escapeHtml = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const paragraph = (value) =>
  escapeHtml(value).replace(/\r?\n/g, "<br />");

const brandHeader = () => `
  <tr>
    <td style="padding:28px 34px 18px;text-align:left">
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:800;line-height:1.1;color:#111827;letter-spacing:-0.02em">
        KitchenJobs<span style="color:#f97316">.in</span>
      </div>
      <div style="margin-top:7px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.4;color:#6b7280">
        Hospitality careers and hiring
      </div>
    </td>
  </tr>
`;

const actionButton = (action) =>
  action
    ? `
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top:28px">
        <tr>
          <td style="border-radius:999px;background:#f97316">
            <a href="${escapeHtml(action.href)}" style="display:inline-block;padding:14px 24px;border-radius:999px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:700;line-height:1;color:#ffffff;text-decoration:none">
              ${escapeHtml(action.label)}
            </a>
          </td>
        </tr>
      </table>`
    : "";

const layout = ({ eyebrow, title, content, action }) => `
  <!doctype html>
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <title>${escapeHtml(title)}</title>
    </head>
    <body style="margin:0;padding:0;background:#fff7ed;font-family:Arial,Helvetica,sans-serif;color:#111827;-webkit-font-smoothing:antialiased">
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="width:100%;background:#fff7ed">
        <tr>
          <td align="center" style="padding:34px 14px">
            <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="width:100%;max-width:640px;border-collapse:separate;background:#ffffff;border:1px solid #fed7aa;border-radius:24px;overflow:hidden;box-shadow:0 18px 44px rgba(249,115,22,0.10)">
              <tr>
                <td style="height:7px;background:#f97316;font-size:0;line-height:0">&nbsp;</td>
              </tr>
              ${brandHeader()}
              <tr>
                <td style="padding:6px 34px 36px;text-align:left">
                  <div style="margin:0 0 12px;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:800;line-height:1.4;text-transform:uppercase;letter-spacing:0.12em;color:#f97316">
                    ${escapeHtml(eyebrow)}
                  </div>
                  <h1 style="margin:0 0 18px;font-family:Arial,Helvetica,sans-serif;font-size:28px;font-weight:800;line-height:1.22;letter-spacing:-0.03em;color:#111827">
                    ${escapeHtml(title)}
                  </h1>
                  <div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.75;color:#4b5563">
                    ${content}
                  </div>
                  ${actionButton(action)}
                </td>
              </tr>
              <tr>
                <td style="padding:18px 34px;background:#fffaf5;border-top:1px solid #ffedd5;text-align:left">
                  <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#6b7280">
                    KitchenJobs.in &middot; Hospitality careers and hiring
                  </p>
                  <p style="margin:6px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.6;color:#9ca3af">
                    This is an automated message. Please do not share OTPs or passwords with anyone.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>
`;

const detailRows = (items) =>
  items
    .filter(([, value]) => value)
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:12px 14px;border-bottom:1px solid #ffedd5;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:800;line-height:1.5;text-transform:uppercase;letter-spacing:0.06em;color:#9a3412;vertical-align:top;width:34%">
            ${escapeHtml(label)}
          </td>
          <td style="padding:12px 14px;border-bottom:1px solid #ffedd5;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#374151;vertical-align:top">
            ${paragraph(value)}
          </td>
        </tr>`
    )
    .join("");

const detailsTable = (items) => `
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="width:100%;margin:20px 0 0;border-collapse:separate;border-spacing:0;background:#fffaf5;border:1px solid #ffedd5;border-radius:16px;overflow:hidden">
    ${detailRows(items)}
  </table>
`;

const messageBlock = (title, message) => `
  <div style="margin-top:22px;padding:18px 20px;background:#ffffff;border:1px solid #ffedd5;border-radius:16px">
    <p style="margin:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:800;line-height:1.5;color:#111827">
      ${escapeHtml(title)}
    </p>
    <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.75;color:#4b5563">
      ${paragraph(message)}
    </p>
  </div>
`;

const greeting = (name) => `
  <p style="margin:0 0 14px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.75;color:#374151">
    Hi ${escapeHtml(name)},
  </p>
`;

const formatEmailDate = (value) => {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return "";
  }
};

const textParagraph = (value) => `
  <p style="margin:0 0 14px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.75;color:#4b5563">
    ${value}
  </p>
`;

export const contactInquiryEmail = (inquiry) =>
  layout({
    eyebrow: inquiry.type === "sales" ? "Sales enquiry" : "Support enquiry",
    title:
      inquiry.type === "sales"
        ? `New hiring enquiry from ${inquiry.name}`
        : inquiry.subject,
    content: `
      ${detailsTable([
        ["Name", inquiry.name],
        ["Email", inquiry.email],
        ["Company", inquiry.companyName],
        ["Phone", inquiry.phone],
        ["Requirement", inquiry.hiringRequirement],
        ["Subject", inquiry.subject],
      ])}
      ${messageBlock("Message", inquiry.message)}
    `,
  });

export const inquiryConfirmationEmail = ({ name, type }) =>
  layout({
    eyebrow: "Message received",
    title: `Thanks, ${name}. We have your message.`,
    content: `
      ${textParagraph(
        `Our ${type === "sales" ? "sales" : "support"} team will review your enquiry and reply as soon as possible.`
      )}
      ${textParagraph(
        "You can reply to this email if you need to add more information."
      )}
    `,
  });

export const supportTicketEmail = ({
  name,
  ticketNumber,
  subject,
  heading,
  message,
  ticketUrl,
}) =>
  layout({
    eyebrow: `Support ticket ${ticketNumber}`,
    title: heading,
    content: `
      ${greeting(name || "there")}
      ${textParagraph(message)}
      ${detailsTable([
        ["Ticket", ticketNumber],
        ["Subject", subject],
      ])}
      ${textParagraph("Open the private ticket to read the complete conversation or send a reply. Never send passwords, OTPs or payment credentials through support.")}
    `,
    action: ticketUrl ? { label: "View support ticket", href: ticketUrl } : undefined,
  });


export const accountDeletionScheduledEmail = ({ name, deletionDate, loginUrl, role }) =>
  layout({
    eyebrow: "Account deletion scheduled",
    title: "Your KitchenJobs account is scheduled for deletion",
    content: `
      ${greeting(name || "there")}
      ${textParagraph(
        `We received your request to delete your KitchenJobs account. Your account is scheduled for deletion on <strong style="color:#111827">${escapeHtml(
          deletionDate || "after 30 days"
        )}</strong>.`
      )}
      ${textParagraph(
        "If this was a mistake, sign in again before the deletion date and your deletion request will be cancelled automatically."
      )}
      ${textParagraph(
        role === "recruiter"
          ? "After the deletion date, your recruiter profile and account data may no longer be recoverable. If the company workspace has other active members, ownership must be transferred before deletion."
          : "After the deletion date, your candidate profile, saved jobs, resume access and account data may no longer be recoverable."
      )}
    `,
    action: loginUrl ? { label: "Keep my account", href: loginUrl } : undefined,
  });
export const applicationSubmittedEmail = ({ name, jobTitle, companyName, jobUrl, locale = "en" }) => {
  const hi = locale === "hi";
  return layout({
    eyebrow: hi ? "आवेदन जमा हो गया" : "Application submitted",
    title: hi ? `${jobTitle} के लिए आपका आवेदन जमा हो गया है` : `Your application for ${jobTitle} is in`,
    content: `
      ${hi ? `<p style="margin:0 0 14px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.75;color:#374151">नमस्ते ${escapeHtml(name)},</p>` : greeting(name)}
      ${textParagraph(
        hi ? `<strong style="color:#111827">${escapeHtml(companyName)}</strong> में आपका आवेदन सफलतापूर्वक जमा हो गया है। इसकी स्थिति KitchenJobs डैशबोर्ड पर देखें।`
          : `Your application to <strong style="color:#111827">${escapeHtml(companyName)}</strong> was submitted successfully. You can track its progress from your KitchenJobs dashboard.`
      )}
    `,
    action: jobUrl ? { label: hi ? "नौकरी देखें" : "View job", href: jobUrl } : undefined,
  });
};

export const newApplicationEmail = ({
  recruiterName,
  candidateName,
  jobTitle,
  dashboardUrl,
}) =>
  layout({
    eyebrow: "New candidate",
    title: `${candidateName} applied for ${jobTitle}`,
    content: `
      ${greeting(recruiterName || "Recruiter")}
      ${textParagraph(
        "A new candidate has applied to your job. Review the profile and resume from your recruiter dashboard."
      )}
    `,
    action: dashboardUrl
      ? { label: "Review application", href: dashboardUrl }
      : undefined,
  });

export const applicationMilestoneEmail = ({
  recruiterName,
  jobTitle,
  applicationCount,
  dashboardUrl,
}) =>
  layout({
    eyebrow: "Application update",
    title: `${applicationCount} applications received for ${jobTitle}`,
    content: `
      ${greeting(recruiterName || "Recruiter")}
      ${textParagraph(
        `Your opportunity has now received <strong style="color:#111827">${escapeHtml(
          applicationCount
        )}</strong> applications. Review candidates from your recruiter dashboard when you are ready.`
      )}
      ${textParagraph(
        "We will avoid emailing you for every single application and send only important application-volume updates."
      )}
    `,
    action: dashboardUrl
      ? { label: "View applications", href: dashboardUrl }
      : undefined,
  });

export const applicationStatusEmail = ({
  candidateName,
  jobTitle,
  status,
  note,
  dashboardUrl,
  locale = "en",
}) => {
  const hi = locale === "hi";
  return layout({
    eyebrow: hi ? "आवेदन की जानकारी" : "Application update",
    title: `${jobTitle}: ${status}`,
    content: `
      ${hi ? `<p style="margin:0 0 14px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.75;color:#374151">नमस्ते ${escapeHtml(candidateName)},</p>` : greeting(candidateName)}
      ${textParagraph(
        hi ? `आपके आवेदन की स्थिति अब <strong style="color:#111827">${escapeHtml(status)}</strong> है।`
          : `Your application status is now <strong style="color:#111827">${escapeHtml(status)}</strong>.`
      )}
      ${note ? messageBlock(hi ? "भर्ती करने वाले की टिप्पणी" : "Recruiter note", note) : ""}
    `,
    action: dashboardUrl
      ? { label: hi ? "आवेदन देखें" : "View applications", href: dashboardUrl }
      : undefined,
  });
};

export const opportunityModerationEmail = ({
  recruiterName,
  jobTitle,
  status,
  note,
  dashboardUrl,
}) => {
  const statusLabel =
    status === "approved"
      ? "Live"
      : status === "extended"
        ? "Extended"
      : status === "needs_changes"
        ? "Needs changes"
        : status === "rejected"
          ? "Not approved"
          : status || "Updated";
  const title =
    status === "approved"
      ? `${jobTitle} is now live`
      : status === "extended"
        ? `${jobTitle} has been extended`
      : status === "needs_changes"
        ? `${jobTitle} needs changes`
        : status === "rejected"
          ? `${jobTitle} was not approved`
          : `${jobTitle} status updated`;

  return layout({
    eyebrow: "Publishing update",
    title,
    content: `
      ${greeting(recruiterName || "there")}
      ${textParagraph(
        `Your opportunity status is now <strong style="color:#111827">${escapeHtml(statusLabel)}</strong>.`
      )}
      ${
        ["approved", "extended"].includes(status)
          ? textParagraph("Candidates can now see and apply to this opportunity while it remains active.")
          : textParagraph("Please check the admin note, make the required correction, and publish again when ready.")
      }
      ${note ? messageBlock("Admin note", note) : ""}
    `,
    action: dashboardUrl ? { label: "Open recruiter dashboard", href: dashboardUrl } : undefined,
  });
};

export const accountStatusChangedEmail = ({
  name,
  status,
  reason,
  loginUrl,
}) =>
  layout({
    eyebrow: "Account status",
    title:
      status === "blocked"
        ? "Your KitchenJobs account has been blocked"
        : "Your KitchenJobs account is active again",
    content: `
      ${greeting(name || "there")}
      ${
        status === "blocked"
          ? textParagraph("Your KitchenJobs account access has been blocked by the admin team. Active sessions have been revoked.")
          : textParagraph("Your KitchenJobs account has been unblocked. You can sign in again and continue using your workspace.")
      }
      ${reason ? messageBlock("Admin note", reason) : ""}
    `,
    action: status === "active" && loginUrl ? { label: "Sign in", href: loginUrl } : undefined,
  });

export const planUpdatedEmail = ({
  name,
  accountType,
  planName,
  expiresAt,
  plansUrl,
}) =>
  layout({
    eyebrow: "Plan updated",
    title: `Your ${accountType} plan has been updated`,
    content: `
      ${greeting(name || "there")}
      ${textParagraph(
        `Admin has updated your ${escapeHtml(accountType)} plan to <strong style="color:#111827">${escapeHtml(planName || "Free")}</strong>.`
      )}
      ${expiresAt ? textParagraph(`Plan access is active until <strong style="color:#111827">${escapeHtml(formatEmailDate(expiresAt))}</strong>.`) : ""}
    `,
    action: plansUrl ? { label: "View plans", href: plansUrl } : undefined,
  });

export const refundStatusEmail = ({
  name,
  accountType,
  planName,
  amount,
  currency = "INR",
  status,
  note,
  billingUrl,
}) => {
  const statusLabel =
    status === "approved"
      ? "approved and pending gateway settlement"
      : status === "settled"
        ? "settled"
        : "rejected";

  return layout({
    eyebrow: "Refund update",
    title: `Your refund request is ${statusLabel}`,
    content: `
      ${greeting(name || "there")}
      ${textParagraph(
        `Your ${escapeHtml(accountType)} refund request${planName ? ` for <strong style="color:#111827">${escapeHtml(planName)}</strong>` : ""} is now <strong style="color:#111827">${escapeHtml(statusLabel)}</strong>.`
      )}
      ${amount ? detailsTable([["Amount", `${currency.toUpperCase()} ${Number(amount).toLocaleString("en-IN")}`]]) : ""}
      ${note ? messageBlock("Admin note", note) : ""}
    `,
    action: billingUrl ? { label: "Open billing", href: billingUrl } : undefined,
  });
};

const formatInterviewDate = (value, locale = "en") => {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(new Date(value));
  } catch {
    return "";
  }
};

export const interviewScheduledEmail = ({
  candidateName,
  jobTitle,
  interview = {},
  note,
  dashboardUrl,
  locale = "en",
}) => {
  const hi = locale === "hi";
  const modeLabels = hi ? { online: "ऑनलाइन", in_person: "सामने मिलकर", phone: "फ़ोन" } : {
    online: "Online",
    in_person: "In person",
    phone: "Phone call",
  };

  return layout({
    eyebrow: hi ? "इंटरव्यू तय है" : "Interview scheduled",
    title: hi ? `${jobTitle} के लिए इंटरव्यू` : `Interview for ${jobTitle}`,
    content: `
      ${hi ? `<p style="margin:0 0 14px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.75;color:#374151">नमस्ते ${escapeHtml(candidateName)},</p>` : greeting(candidateName)}
      ${textParagraph(
        hi ? `<strong style="color:#111827">${escapeHtml(jobTitle)}</strong> के लिए आपका इंटरव्यू तय हो गया है। नीचे दी गई जानकारी देखें और समय पर तैयार रहें।` : `Your interview has been scheduled for <strong style="color:#111827">${escapeHtml(
          jobTitle
        )}</strong>. Please review the details below and be ready on time.`
      )}
      ${detailsTable([
        [hi ? "तरीका" : "Mode", modeLabels[interview.mode] || interview.mode],
        [hi ? "तारीख और समय" : "Date and time", formatInterviewDate(interview.scheduledAt, locale)],
        [hi ? "जगह" : "Location", interview.location],
        [hi ? "मीटिंग लिंक" : "Meeting link", interview.meetingLink],
        [hi ? "इंटरव्यू की टिप्पणी" : "Interview notes", interview.notes],
      ])}
      ${note ? messageBlock(hi ? "भर्ती करने वाले की टिप्पणी" : "Recruiter note", note) : ""}
    `,
    action: dashboardUrl
      ? { label: hi ? "आवेदन देखें" : "View application", href: dashboardUrl }
      : undefined,
  });
};

export const interviewReminderEmail = ({
  candidateName,
  jobTitle,
  interview = {},
  dashboardUrl,
  locale = "en",
}) => {
  const hi = locale === "hi";
  const modeLabels = hi ? { online: "ऑनलाइन", in_person: "सामने मिलकर", phone: "फ़ोन" } : {
    online: "Online",
    in_person: "In person",
    phone: "Phone call",
  };

  return layout({
    eyebrow: hi ? "इंटरव्यू की याद" : "Interview reminder",
    title: hi ? `${jobTitle} के इंटरव्यू की याद` : `Reminder: ${jobTitle} interview`,
    content: `
      ${hi ? `<p style="margin:0 0 14px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.75;color:#374151">नमस्ते ${escapeHtml(candidateName)},</p>` : greeting(candidateName)}
      ${textParagraph(
        hi ? `<strong style="color:#111827">${escapeHtml(jobTitle)}</strong> के लिए आपके आने वाले इंटरव्यू की यह याद है। अपना रिज़्यूमे तैयार रखें और कुछ मिनट पहले जुड़ें।` : `This is a reminder for your upcoming interview for <strong style="color:#111827">${escapeHtml(
          jobTitle
        )}</strong>. Please keep your resume ready and join a few minutes early.`
      )}
      ${detailsTable([
        [hi ? "तरीका" : "Mode", modeLabels[interview.mode] || interview.mode],
        [hi ? "तारीख और समय" : "Date and time", formatInterviewDate(interview.scheduledAt, locale)],
        [hi ? "जगह" : "Location", interview.location],
        [hi ? "मीटिंग लिंक" : "Meeting link", interview.meetingLink],
        [hi ? "इंटरव्यू की टिप्पणी" : "Interview notes", interview.notes],
      ])}
    `,
    action: dashboardUrl
      ? { label: hi ? "इंटरव्यू की जानकारी देखें" : "View interview details", href: dashboardUrl }
      : undefined,
  });
};

export const welcomeEmail = ({
  name,
  role,
  dashboardUrl,
  temporaryPassword,
  temporaryPasswordExpiresAt,
  createPasswordUrl,
}) =>
  layout({
    eyebrow: "Welcome to KitchenJobs",
    title: `Your ${role} account is ready`,
    content: `
      ${greeting(name)}
      ${textParagraph(
        "Your account has been created successfully. Complete your profile to get the most from KitchenJobs."
      )}
      ${temporaryPassword ? `
        ${textParagraph(
          `Use this one-time temporary password to create your own password. It expires on ${new Date(temporaryPasswordExpiresAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}.`
        )}
        <div style="margin:18px 0;padding:16px 18px;border:1px solid #fed7aa;border-radius:14px;background:#fff7ed;font-family:Consolas,Monaco,monospace;font-size:18px;font-weight:800;letter-spacing:0.04em;color:#9a3412;word-break:break-all">${escapeHtml(temporaryPassword)}</div>
        ${textParagraph("Do not share this temporary password. It can be used only to create your personal password and becomes invalid immediately afterward.")}
      ` : ""}
      ${dashboardUrl && temporaryPassword ? `<p style="margin:18px 0 0"><a href="${escapeHtml(dashboardUrl)}" style="color:#f97316;font-weight:700">Open your dashboard</a></p>` : ""}
    `,
    action: temporaryPassword && createPasswordUrl
      ? { label: "Create my password", href: createPasswordUrl }
      : dashboardUrl
        ? { label: "Open dashboard", href: dashboardUrl }
      : undefined,
  });

export const recruiterVerificationApprovedEmail = ({
  name,
  companyName,
  dashboardUrl,
}) =>
  layout({
    eyebrow: "Verification approved",
    title: "Your recruiter account is verified",
    content: `
      ${greeting(name || "there")}
      ${textParagraph(
        `Your company verification${companyName ? ` for <strong style="color:#111827">${escapeHtml(companyName)}</strong>` : ""} has been approved. You can now access your recruiter dashboard and hiring tools.`
      )}
      ${textParagraph(
        "You can publish opportunities, manage applicants, and continue from your recruiter workspace."
      )}
    `,
    action: dashboardUrl
      ? { label: "Open recruiter dashboard", href: dashboardUrl }
      : undefined,
  });

export const recruiterVerificationRejectedEmail = ({
  name,
  companyName,
  reason,
  onboardingUrl,
}) =>
  layout({
    eyebrow: "Verification update",
    title: "Your recruiter verification needs changes",
    content: `
      ${greeting(name || "there")}
      ${textParagraph(
        `We reviewed your company verification${companyName ? ` for <strong style="color:#111827">${escapeHtml(companyName)}</strong>` : ""}, but it needs a correction before approval.`
      )}
      ${reason ? messageBlock("Reason", reason) : ""}
      ${textParagraph(
        "Please update the required details or documents from your onboarding page and submit again."
      )}
    `,
    action: onboardingUrl
      ? { label: "Update verification", href: onboardingUrl }
      : undefined,
  });

export const recruiterVerificationUpdateEnabledEmail = ({
  name,
  companyName,
  onboardingUrl,
}) =>
  layout({
    eyebrow: "Edit access enabled",
    title: "You can update your verification details",
    content: `
      ${greeting(name || "there")}
      ${textParagraph(
        `Admin has enabled one-time verification edit access${companyName ? ` for <strong style="color:#111827">${escapeHtml(companyName)}</strong>` : ""}.`
      )}
      ${textParagraph(
        "Please update your company verification details or documents and submit them again when ready."
      )}
    `,
    action: onboardingUrl
      ? { label: "Open onboarding", href: onboardingUrl }
      : undefined,
  });

export const candidatePlanRenewalEmail = ({ name, planName, expiresAt, plansUrl }) =>
  layout({
    eyebrow: "Candidate plan reminder",
    title: `Your ${planName} plan expires soon`,
    content: `
      ${greeting(name)}
      ${textParagraph(`Your candidate plan is active until ${new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "long", year: "numeric" }).format(new Date(expiresAt))}. Renew before expiry to keep your application allowance and career tools.`)}
      ${textParagraph("KitchenJobs does not renew or charge you automatically unless recurring billing is explicitly enabled in the future.")}
    `,
    action: plansUrl ? { label: "Review candidate plans", href: plansUrl } : undefined,
  });

export const promotionOfferEmail = ({
  accountType = "recruiter",
  name,
  offerName,
  planName,
  durationDays,
  couponCode,
  endsAt,
  message,
  claimUrl,
  reminder = false,
}) => {
  const candidate = accountType === "candidate";
  return layout({
    eyebrow: reminder ? "Offer ending soon" : candidate ? "Candidate career plan offer" : "Recruiter growth offer",
    title: reminder ? `${offerName} ends soon` : offerName,
    content: `
      ${greeting(name || "there")}
      ${message ? messageBlock("A message from KitchenJobs", message) : textParagraph(candidate
        ? "Unlock more candidate plan benefits on KitchenJobs with this limited offer."
        : "Grow your hiring reach on KitchenJobs with this limited recruiter offer.")}
      ${detailsTable([
        ["Plan", planName],
        ["Access", `${durationDays} days`],
        ["Coupon", couponCode],
        ["Claim by", formatEmailDate(endsAt)],
      ])}
      ${textParagraph(`Open the secure KitchenJobs checkout while signed in to the ${candidate ? "candidate" : "recruiter"} account that received this email. No automatic renewal is started by this coupon.`)}
    `,
    action: claimUrl ? { label: candidate ? "Claim candidate offer" : "Claim recruiter offer", href: claimUrl } : undefined,
  });
};

export const recruiterPromotionOfferEmail = (data) => promotionOfferEmail({
  ...data,
  accountType: "recruiter",
});

export const adminAccessEmail = ({
  name,
  position,
  modules = [],
  loginUrl,
  resetUrl,
  assignedBy,
}) =>
  layout({
    eyebrow: "Admin access",
    title: "Your KitchenJobs admin access is ready",
    content: `
      ${greeting(name)}
      ${textParagraph(
        `You have been added to the KitchenJobs admin workspace${assignedBy ? ` by <strong style="color:#111827">${escapeHtml(assignedBy)}</strong>` : ""}.`
      )}
      ${detailsTable([
        ["Position", position || "Admin team member"],
        ["Access modules", modules.length ? modules.join(", ") : "Administrative"],
      ])}
      ${messageBlock(
        "Secure sign in",
        "For security, we do not send passwords by email. Use your registered mobile number to set/reset your password with OTP, then sign in from the admin login page."
      )}
      ${resetUrl ? textParagraph(`Password setup: <a href="${escapeHtml(resetUrl)}" style="color:#f97316;font-weight:800;text-decoration:none">set or reset password with OTP</a>.`) : ""}
    `,
    action: loginUrl ? { label: "Open admin login", href: loginUrl } : undefined,
  });

export const adminSecurityChangedEmail = ({
  name,
  title,
  message,
  details = [],
  actionLabel,
  actionUrl,
}) =>
  layout({
    eyebrow: "Admin security",
    title: title || "Your KitchenJobs admin account was updated",
    content: `
      ${greeting(name || "there")}
      ${textParagraph(message || "A security-related change was made to your KitchenJobs admin account by the Supreme Admin.")}
      ${details.length ? detailsTable(details) : ""}
      ${messageBlock(
        "Was this unexpected?",
        "Contact the KitchenJobs platform owner immediately. Never share an OTP, password or authenticator code with anyone."
      )}
    `,
    action: actionUrl ? { label: actionLabel || "Open admin login", href: actionUrl } : undefined,
  });

