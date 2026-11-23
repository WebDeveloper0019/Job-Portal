import mongoose from "mongoose";

const googleIndexingSubmissionSchema = new mongoose.Schema(
  {
    opportunity: { type: mongoose.Schema.Types.ObjectId, ref: "Job", index: true },
    publicId: { type: String, trim: true, maxlength: 80, index: true },
    url: { type: String, required: true, trim: true, maxlength: 1000, index: true },
    notificationType: {
      type: String,
      enum: ["URL_UPDATED", "URL_DELETED"],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["submitted", "failed", "skipped"],
      required: true,
      index: true,
    },
    configured: { type: Boolean, required: true },
    errorCode: { type: String, trim: true, maxlength: 120 },
    errorMessage: { type: String, trim: true, maxlength: 1000 },
    submittedAt: Date,
  },
  { timestamps: true }
);

googleIndexingSubmissionSchema.index({ createdAt: -1, status: 1 });
googleIndexingSubmissionSchema.index({ url: 1, createdAt: -1 });
googleIndexingSubmissionSchema.index({ createdAt: 1 }, { expireAfterSeconds: 180 * 24 * 60 * 60 });

export default mongoose.model("GoogleIndexingSubmission", googleIndexingSubmissionSchema);
