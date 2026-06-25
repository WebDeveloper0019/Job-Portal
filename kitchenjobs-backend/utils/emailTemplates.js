const escapeHtml = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const paragraph = (value) =>
  escapeHtml(value).replace(/\r?\n/g, "<br />");

const brandHeader = () => {
  const logoUrl = process.env.EMAIL_LOGO_URL?.trim();

  return `
    <div style="padding:22px 32px 8px">
      <table role="presentation" cellspacing="0" cellpadding="0" border="0">
        <tr>
          ${
            logoUrl
              ? `<td style="padding-right:12px;vertical-align:middle">
                  <img src="${escapeHtml(logoUrl)}" width="70" height="40" alt="KitchenJobs.in" style="display:block;border:0;outline:none;text-decoration:none" />
                </td>`
              : ""
          }
          <td style="vertical-align:middle">
            <div style="font-size:20px;font-weight:800;line-height:1;color:#1f2937">
              KitchenJobs<span style="color:#f97316">.in</span>
            </div>
            <div style="margin-top:5px;font-size:11px;color:#6b7280">
              Hospitality Careers &amp; Hiring
            </div>
          </td>
        </tr>
      </table>
    </div>
  `;
};

const layout = ({ eyebrow, title, content, action }) => `
  <!doctype html>
  <html lang="en">
    <body style="margin:0;background:#fff7ed;font-family:Arial,sans-serif;color:#111827">
      <div style="padding:32px 16px">
        <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #fed7aa;border-radius:20px;overflow:hidden">
          <div style="height:6px;background:#f97316"></div>
          ${brandHeader()}
          <div style="padding:24px 32px 32px">
            <p style="margin:0 0 10px;color:#f97316;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em">${escapeHtml(eyebrow)}</p>
            <h1 style="margin:0 0 20px;font-size:26px;line-height:1.25">${escapeHtml(title)}</h1>
            <div style="font-size:15px;line-height:1.7;color:#4b5563">${content}</div>
            ${
              action
                ? `<a href="${escapeHtml(action.href)}" style="display:inline-block;margin-top:24px;padding:13px 22px;border-radius:999px;background:#f97316;color:#ffffff;text-decoration:none;font-weight:700">${escapeHtml(action.label)}</a>`
                : ""
            }
          </div>
          <div style="padding:18px 32px;background:#fffaf5;color:#6b7280;font-size:12px">
            KitchenJobs.in · Hospitality careers and hiring
          </div>
        </div>
      </div>
    </body>
  </html>
`;

const detailRows = (items) =>
  items
    .filter(([, value]) => value)
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:8px 12px;font-weight:700;vertical-align:top">${escapeHtml(label)}</td>
          <td style="padding:8px 12px">${paragraph(value)}</td>
        </tr>`
    )
    .join("");

export const contactInquiryEmail = (inquiry) =>
  layout({
    eyebrow: inquiry.type === "sales" ? "Sales enquiry" : "Support enquiry",
    title:
      inquiry.type === "sales"
        ? `New hiring enquiry from ${inquiry.name}`
        : inquiry.subject,
    content: `
      <table style="width:100%;border-collapse:collapse;background:#fffaf5;border-radius:12px">
        ${detailRows([
          ["Name", inquiry.name],
          ["Email", inquiry.email],
          ["Company", inquiry.companyName],
          ["Phone", inquiry.phone],
          ["Requirement", inquiry.hiringRequirement],
          ["Subject", inquiry.subject],
        ])}
      </table>
      <p style="margin:22px 0 0"><strong>Message</strong></p>
      <p style="margin:8px 0 0">${paragraph(inquiry.message)}</p>
    `,
  });

export const inquiryConfirmationEmail = ({ name, type }) =>
  layout({
    eyebrow: "Message received",
    title: `Thanks, ${name}. We have your message.`,
    content: `
      <p>Our ${type === "sales" ? "sales" : "support"} team will review your enquiry and reply as soon as possible.</p>
      <p>You can reply to this email if you need to add more information.</p>
    `,
  });

export const applicationSubmittedEmail = ({ name, jobTitle, companyName, jobUrl }) =>
  layout({
    eyebrow: "Application submitted",
    title: `Your application for ${jobTitle} is in`,
    content: `
      <p>Hi ${escapeHtml(name)},</p>
      <p>Your application to <strong>${escapeHtml(companyName)}</strong> was submitted successfully. You can track its progress from your KitchenJobs dashboard.</p>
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
    content: `<p>Hi ${escapeHtml(recruiterName || "Recruiter")},</p><p>A new candidate has applied to your job. Review the profile and resume from your recruiter dashboard.</p>`,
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
      <p>Hi ${escapeHtml(candidateName)},</p>
      <p>Your application status is now <strong>${escapeHtml(status)}</strong>.</p>
      ${note ? `<p><strong>Recruiter note:</strong><br />${paragraph(note)}</p>` : ""}
    `,
    action: dashboardUrl
      ? { label: "View applications", href: dashboardUrl }
      : undefined,
  });

export const welcomeEmail = ({ name, role, dashboardUrl }) =>
  layout({
    eyebrow: "Welcome to KitchenJobs",
    title: `Your ${role} account is ready`,
    content: `<p>Hi ${escapeHtml(name)},</p><p>Your account has been created successfully. Complete your profile to get the most from KitchenJobs.</p>`,
    action: dashboardUrl
      ? { label: "Open dashboard", href: dashboardUrl }
      : undefined,
  });
