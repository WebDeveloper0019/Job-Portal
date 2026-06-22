import "dotenv/config";
import connectDB from "../config/connectDB.js";
import User from "../models/user.model.js";

const requiredEnv = [
  "ADMIN_NAME",
  "ADMIN_EMAIL",
  "ADMIN_PHONE",
  "ADMIN_PASSWORD",
];

const missingEnv = requiredEnv.filter((key) => !process.env[key]);

if (missingEnv.length) {
  console.error(`Missing admin env values: ${missingEnv.join(", ")}`);
  process.exit(1);
}

await connectDB();

const email = process.env.ADMIN_EMAIL.trim().toLowerCase();

const existingAdmin = await User.findOne({ email }).select("+password");

if (existingAdmin) {
  existingAdmin.name = process.env.ADMIN_NAME;
  existingAdmin.phone = process.env.ADMIN_PHONE;
  existingAdmin.role = "admin";
  existingAdmin.status = "active";
  existingAdmin.isEmailVerified = true;
  existingAdmin.isPhoneVerified = true;

  if (process.env.ADMIN_PASSWORD) {
    existingAdmin.password = process.env.ADMIN_PASSWORD;
  }

  await existingAdmin.save();

  console.log(`Admin updated: ${email}`);
  process.exit(0);
}

await User.create({
  name: process.env.ADMIN_NAME,
  email,
  phone: process.env.ADMIN_PHONE,
  password: process.env.ADMIN_PASSWORD,
  role: "admin",
  status: "active",
  isEmailVerified: true,
  isPhoneVerified: true,
});

console.log(`Admin created: ${email}`);
process.exit(0);
