import mongoose from "mongoose";

const companyLocationSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  code: { type: String, trim: true, uppercase: true, maxlength: 30 },
  type: { type: String, enum: ["head_office", "hotel", "restaurant", "cafe", "bakery", "cloud_kitchen", "resort", "catering_unit", "other"], default: "other", index: true },
  address: {
    line1: { type: String, trim: true },
    line2: { type: String, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, trim: true },
    country: { type: String, trim: true, default: "India" },
    pincode: { type: String, trim: true },
    coordinates: { type: [Number], index: "2dsphere" },
  },
  contact: { name: String, email: String, phone: String },
  cuisines: [{ type: String, trim: true, maxlength: 80 }],
  facilities: [{ type: String, trim: true, maxlength: 120 }],
  status: { type: String, enum: ["active", "closed", "draft"], default: "active", index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

companyLocationSchema.index({ company: 1, code: 1 }, { unique: true, sparse: true });
companyLocationSchema.index({ company: 1, status: 1, "address.city": 1 });

const CompanyLocation = mongoose.model("CompanyLocation", companyLocationSchema);
export default CompanyLocation;
