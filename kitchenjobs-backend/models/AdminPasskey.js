import mongoose from "mongoose";

const adminPasskeySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    credentialId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    publicKey: {
      type: String,
      required: true,
      select: false,
    },
    counter: {
      type: Number,
      default: 0,
    },
    deviceType: {
      type: String,
      trim: true,
    },
    backedUp: {
      type: Boolean,
      default: false,
    },
    transports: [{ type: String, trim: true }],
    name: {
      type: String,
      trim: true,
      default: "Admin passkey",
    },
    lastUsedAt: Date,
    status: {
      type: String,
      enum: ["active", "revoked"],
      default: "active",
      index: true,
    },
  },
  { timestamps: true }
);

adminPasskeySchema.index({ user: 1, status: 1, createdAt: -1 });

const AdminPasskey = mongoose.model("AdminPasskey", adminPasskeySchema);

export default AdminPasskey;
