import { asyncHandler } from "../utils/asyncHandler.js";
import { scheduleAccountDeletion } from "../utils/accountDeletion.js";
import { accountDeletionScheduledEmail } from "../utils/emailTemplates.js";
import { sendEmailSafely } from "../utils/sendEmail.js";

const schedule = (role) =>
  asyncHandler(async (req, res) => {
    const { user, deletionScheduledAt } = await scheduleAccountDeletion({
      userId: req.user._id,
      expectedRole: role,
      reason: req.body?.reason,
    });
    const deletionDate = deletionScheduledAt.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, "");
    const loginPath = role === "recruiter" ? "/recruiter" : "/login";

    await sendEmailSafely(
      {
        to: user.email,
        subject: "KitchenJobs account deletion scheduled",
        html: accountDeletionScheduledEmail({
          name: user.name,
          deletionDate,
          loginUrl: clientUrl ? `${clientUrl}${loginPath}` : undefined,
          role,
        }),
        tags: [{ name: "category", value: "account_deletion_scheduled" }],
      },
      `${role} account deletion email`
    );

    res.status(202).json({
      success: true,
      message:
        "Your account deletion request is scheduled. Sign in within 30 days to cancel it.",
      data: {
        deletionScheduledAt,
        recoveryAvailableUntil: deletionScheduledAt,
      },
    });
  });

export const scheduleCandidateAccountDeletion = schedule("candidate");
export const scheduleRecruiterAccountDeletion = schedule("recruiter");
