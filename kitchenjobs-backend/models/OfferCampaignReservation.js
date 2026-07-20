import mongoose from "mongoose";

const offerCampaignReservationSchema = new mongoose.Schema(
  {
    _id: { type: String },
    accountType: {
      type: String,
      enum: ["candidate", "recruiter"],
      required: true,
    },
    campaignKey: { type: String, required: true, trim: true, maxlength: 100 },
    activeCount: { type: Number, default: 0, min: 0 },
    userCounts: { type: mongoose.Schema.Types.Mixed, default: {} },
    reservations: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);

offerCampaignReservationSchema.index({
  "reservations.providerSessionId": 1,
});

export default mongoose.model(
  "OfferCampaignReservation",
  offerCampaignReservationSchema
);
