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
export const applicationSubmittedEmail = ({ name, jobTitle, companyName, jobUrl }) =>
  layout({
    eyebrow: "Application submitted",
    title: `Your application for ${jobTitle} is in`,
    content: `
      ${greeting(name)}
      ${textParagraph(
        `Your application to <strong style="color:#111827">${escapeHtml(
          companyName
        )}</strong> was submitted successfully. You can track its progress from your KitchenJobs dashboard.`
      )}
    `,
    action: jobUrl ? { label: "View job", href: jobUrl } : undefined,
  });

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

export const applicationStatusEmail = ({
  candidateName,
  jobTitle,
  status,
  note,
  dashboardUrl,
}) =>
  layout({
    eyebrow: "Application update",
    title: `${jobTitle}: ${status}`,
    content: `
      ${greeting(candidateName)}
      ${textParagraph(
        `Your application status is now <strong style="color:#111827">${escapeHtml(
          status
        )}</strong>.`
      )}
      ${note ? messageBlock("Recruiter note", note) : ""}
    `,
    action: dashboardUrl
      ? { label: "View applications", href: dashboardUrl }
      : undefined,
  });

const formatInterviewDate = (value) => {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("en-IN", {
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
}) => {
  const modeLabels = {
    online: "Online",
    in_person: "In person",
    phone: "Phone call",
  };

  return layout({
    eyebrow: "Interview scheduled",
    title: `Interview for ${jobTitle}`,
    content: `
      ${greeting(candidateName)}
      ${textParagraph(
        `Your interview has been scheduled for <strong style="color:#111827">${escapeHtml(
          jobTitle
        )}</strong>. Please review the details below and be ready on time.`
      )}
      ${detailsTable([
        ["Mode", modeLabels[interview.mode] || interview.mode],
        ["Date and time", formatInterviewDate(interview.scheduledAt)],
        ["Location", interview.location],
        ["Meeting link", interview.meetingLink],
        ["Interview notes", interview.notes],
      ])}
      ${note ? messageBlock("Recruiter note", note) : ""}
    `,
    action: dashboardUrl
      ? { label: "View application", href: dashboardUrl }
      : undefined,
  });
};

export const interviewReminderEmail = ({
  candidateName,
  jobTitle,
  interview = {},
  dashboardUrl,
}) => {
  const modeLabels = {
    online: "Online",
    in_person: "In person",
    phone: "Phone call",
  };

  return layout({
    eyebrow: "Interview reminder",
    title: `Reminder: ${jobTitle} interview`,
    content: `
      ${greeting(candidateName)}
      ${textParagraph(
        `This is a reminder for your upcoming interview for <strong style="color:#111827">${escapeHtml(
          jobTitle
        )}</strong>. Please keep your resume ready and join a few minutes early.`
      )}
      ${detailsTable([
        ["Mode", modeLabels[interview.mode] || interview.mode],
        ["Date and time", formatInterviewDate(interview.scheduledAt)],
        ["Location", interview.location],
        ["Meeting link", interview.meetingLink],
        ["Interview notes", interview.notes],
      ])}
    `,
    action: dashboardUrl
      ? { label: "View interview details", href: dashboardUrl }
      : undefined,
  });
};

export const welcomeEmail = ({ name, role, dashboardUrl }) =>
  layout({
    eyebrow: "Welcome to KitchenJobs",
    title: `Your ${role} account is ready`,
    content: `
      ${greeting(name)}
      ${textParagraph(
        "Your account has been created successfully. Complete your profile to get the most from KitchenJobs."
      )}
    `,
    action: dashboardUrl
      ? { label: "Open dashboard", href: dashboardUrl }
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

