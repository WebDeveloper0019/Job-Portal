import "dotenv/config";
import mongoose from "mongoose";
import slugify from "slugify";
import connectDB from "../config/connectDB.js";
import { closeValkey, connectValkey } from "../config/valkey.js";
import Job from "../models/Job.js";
import { bumpCacheVersion } from "./cache.js";

const profiles = [
  { title: "Commis Chef", category: "chef", skills: ["Food Preparation", "Kitchen Operations"] },
  { title: "Demi Chef", category: "chef", skills: ["Mise en Place", "Food Safety"] },
  { title: "Chef de Partie", category: "chef", skills: ["Section Management", "Menu Execution"] },
  { title: "Sous Chef", category: "chef", skills: ["Team Leadership", "Menu Planning"] },
  { title: "Executive Chef", category: "chef", skills: ["Kitchen Leadership", "Cost Control"] },
  { title: "Pastry Chef", category: "bakery", skills: ["Pastry", "Desserts"] },
  { title: "Bakery Chef", category: "bakery", skills: ["Bread Making", "Bakery Operations"] },
  { title: "Kitchen Helper", category: "kitchen_staff", skills: ["Kitchen Support", "Cleaning"] },
  { title: "Steward", category: "restaurant", skills: ["Guest Service", "Table Setup"] },
  { title: "Bartender", category: "barista", skills: ["Beverage Service", "Mixology"] },
  { title: "Waiter", category: "restaurant", skills: ["Order Taking", "Guest Service"] },
  { title: "Restaurant Manager", category: "restaurant", skills: ["Restaurant Operations", "Team Management"] },
  { title: "Hotel Manager", category: "hotel", skills: ["Hotel Operations", "Revenue Management"] },
  { title: "Housekeeping Staff", category: "housekeeping", skills: ["Room Cleaning", "Hygiene Standards"] },
  { title: "Front Office Executive", category: "front_office", skills: ["Guest Relations", "Reservations"] },
  { title: "Dishwasher", category: "kitchen_staff", skills: ["Dishwashing", "Utensil Washing"] },
  { title: "Kitchen Cleaner", category: "kitchen_staff", skills: ["Kitchen Cleaning", "Surface Sanitization"] },
  { title: "Vegetable Cutter", category: "kitchen_staff", skills: ["Vegetable Cutting", "Food Preparation"] },
  { title: "Momos Maker", category: "chef", skills: ["Momos Making", "Food Preparation"] },
  { title: "Chinese Fast Food Cook", category: "chef", skills: ["Chinese Fast Food", "Chowmein Making"] },
  { title: "Chaat Maker", category: "chef", skills: ["Chaat Preparation", "Food Safety"] },
  { title: "Pani Puri Maker", category: "chef", skills: ["Pani Puri Preparation", "Food Hygiene"] },
  { title: "Dosa Maker", category: "chef", skills: ["Dosa Making", "South Indian Cuisine"] },
  { title: "Tea Maker", category: "barista", skills: ["Tea Preparation", "Beverage Service"] },
  { title: "Juice Maker", category: "barista", skills: ["Juice Preparation", "Beverage Service"] },
  { title: "Street Food Cook", category: "chef", skills: ["Street Food Preparation", "Food Safety"] },
  { title: "Food Packing Staff", category: "kitchen_staff", skills: ["Food Packing", "Order Dispatch"] },
  { title: "Canteen Helper", category: "kitchen_staff", skills: ["Kitchen Support", "Cleaning"] },
  { title: "Room Attendant", category: "housekeeping", skills: ["Room Cleaning", "Hygiene Standards"] },
];

const locations = [
  ["Delhi", "Delhi"],
  ["Gurgaon", "Haryana"],
  ["Noida", "Uttar Pradesh"],
  ["Mumbai", "Maharashtra"],
  ["Bengaluru", "Karnataka"],
  ["Goa", "Goa"],
  ["Pune", "Maharashtra"],
  ["Hyderabad", "Telangana"],
  ["Chennai", "Tamil Nadu"],
  ["Kolkata", "West Bengal"],
];

const jobTypes = ["full_time", "part_time", "contract", "temporary"];
const experienceBands = [
  { min: 0, max: 0, level: "fresher" },
  { min: 0, max: 1, level: "any" },
  { min: 1, max: 2, level: "experienced" },
  { min: 2, max: 4, level: "experienced" },
  { min: 3, max: 5, level: "experienced" },
  { min: 5, max: 9, level: "experienced" },
];

const companies = [
  "Taj Hospitality",
  "The Grand Kitchen",
  "Fresh Oven Hotels",
  "Royal Spice Group",
  "Urban Plate Hospitality",
  "Blue Orchid Resorts",
  "Metro Dine Restaurants",
  "Coastal Stay Hotels",
  "Heritage Kitchens",
  "Prime Guest Services",
];

const buildJobs = (count = 100) =>
  Array.from({ length: count }, (_, index) => {
    const profile = profiles[index % profiles.length];
    const [city, state] = locations[index % locations.length];
    const experience = experienceBands[index % experienceBands.length];
    const companyName = companies[index % companies.length];
    const annualMinLpa = 2 + (index % 24);
    const annualMaxLpa = Math.min(50, annualMinLpa + 2 + (index % 6));
    const publishedDaysAgo = index % 30;
    const title = profile.title;
    const createdAt = new Date();
    const publicId = `job-${String(index + 1).padStart(3, "0")}`;

    return {
      title,
      publicId,
      slug: `${slugify(title, { lower: true, strict: true })}-${slugify(city, {
        lower: true,
        strict: true,
      })}-${publicId}`,
      category: profile.category,
      jobType: jobTypes[index % jobTypes.length],
      workMode: "onsite",
      location: {
        city,
        state,
        country: "India",
        address: `${index + 10}, Hospitality District, ${city}`,
      },
      salary: {
        min: Math.round((annualMinLpa * 100000) / 12),
        max: Math.round((annualMaxLpa * 100000) / 12),
        period: "monthly",
        isDisclosed: true,
      },
      experience: { ...experience },
      openings: 1 + (index % 8),
      skills: [...profile.skills, "Hospitality", "Communication"],
      tags: [
        profile.category.replace(/_/g, " "),
        jobTypes[index % jobTypes.length].replace(/_/g, " "),
        index % 3 === 0 ? "Urgent Hiring" : "Verified Employer",
      ],
      description: `${companyName} is hiring a ${title} in ${city}. The role offers structured hospitality training, a professional workplace, clear responsibilities, and growth opportunities.`,
      responsibilities: [
        `Handle daily ${title.toLowerCase()} responsibilities efficiently.`,
        "Follow hygiene, safety, quality, and guest-service standards.",
        "Coordinate with the operations team during scheduled shifts.",
      ],
      requirements: [
        experience.level === "fresher"
          ? "Freshers with hospitality interest may apply."
          : `${experience.min}-${experience.max} years of relevant experience.`,
        "Good communication and teamwork skills.",
      ],
      benefits: [
        "Duty meals",
        "Uniform support",
        "Performance incentives",
        "Career growth opportunities",
      ],
      company: {
        name: companyName,
        logo: "/images/dashboard/company-logo1.svg",
        rating: Number((3.8 + (index % 12) / 10).toFixed(1)),
        reviewsCount: 250 + index * 37,
        industry: "Hospitality",
        description: `${companyName} operates professional hotel, restaurant, bakery, and guest-service teams across India.`,
      },
      status: "active",
      moderationStatus: "approved",
      seedSource: "demo_jobs",
      isFeatured: index % 10 === 0,
      isUrgent: index % 7 === 0,
      applicationsCount: index % 45,
      views: 100 + index * 23,
      publishedAt: new Date(
        Date.now() - publishedDaysAgo * 24 * 60 * 60 * 1000
      ),
      expiresAt: new Date(Date.now() + (30 + (index % 30)) * 24 * 60 * 60 * 1000),
      createdAt,
      updatedAt: createdAt,
      __v: 0,
    };
  });

export const generateSeedJobs = buildJobs;

const seedJobs = async () => {
  await connectDB();
  await connectValkey();

  const jobs = buildJobs(100);
  const deletion = await Job.deleteMany({ seedSource: "demo_jobs" });
  const insertion = await Job.collection.insertMany(jobs, { ordered: true });
  await bumpCacheVersion("jobs");

  console.log(
    `Replaced ${deletion.deletedCount} regular jobs with ${insertion.insertedCount} new regular jobs.`
  );
};

seedJobs()
  .catch((error) => {
    console.error("Job seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeValkey().catch(() => {});
    await mongoose.connection.close().catch(() => {});
  });
