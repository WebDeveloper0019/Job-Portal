import "dotenv/config";
import connectDB from "../config/connectDB.js";
import Job from "../models/Job.js";

const jobs = [
  {
    title: "Sous Chef",
    category: "chef",
    jobType: "full_time",
    location: { city: "Delhi", state: "Delhi" },
    salary: { min: 35000, max: 50000, period: "monthly" },
    experience: { min: 2, max: 4, level: "experienced" },
    openings: 4,
    skills: ["Indian Cuisine", "Kitchen Operations", "Food Safety", "Menu Planning"],
    tags: ["Luxury Hotel", "Fine Dining", "Immediate Joining"],
    description:
      "We are looking for a skilled Sous Chef to support kitchen operations, assist in menu execution, maintain hygiene standards, and coordinate with the head chef for daily food preparation.",
    responsibilities: [
      "Assist in daily kitchen operations and food preparation.",
      "Maintain hygiene, safety and quality standards.",
      "Support menu planning and ingredient management.",
      "Guide junior kitchen staff during service hours.",
    ],
    company: {
      name: "Taj Hotels",
      logo: "/images/dashboard/company-logo1.svg",
      rating: 4.2,
      reviewsCount: 8500,
      industry: "Luxury Hotel Chain",
      description:
        "Taj Hotels is one of India's leading hospitality brands, known for luxury service, premium dining experiences, and excellent career growth opportunities.",
    },
    isFeatured: true,
  },
  {
    title: "Commis Chef",
    category: "chef",
    jobType: "full_time",
    location: { city: "Gurugram", state: "Haryana" },
    salary: { min: 18000, max: 25000, period: "monthly" },
    experience: { min: 0, max: 2, level: "any" },
    openings: 6,
    skills: ["Kitchen Operations", "Food Preparation", "Food Safety"],
    tags: ["Kitchen Operations", "Freshers", "Training Provided"],
    description:
      "Join The Grand Kitchen as a Commis Chef and support food preparation, hygiene, plating, and service operations.",
    responsibilities: [
      "Prepare ingredients before service.",
      "Support senior chefs during live orders.",
      "Maintain workstation cleanliness.",
    ],
    company: {
      name: "The Grand Kitchen",
      logo: "/images/dashboard/company-logo1.svg",
      rating: 4.1,
      reviewsCount: 2400,
      industry: "Restaurant",
      description:
        "The Grand Kitchen is a premium restaurant brand focused on quality food, service excellence, and team growth.",
    },
  },
  {
    title: "Bakery Assistant",
    category: "bakery",
    jobType: "full_time",
    location: { city: "Noida", state: "Uttar Pradesh" },
    salary: { min: 12000, max: 18000, period: "monthly" },
    experience: { min: 0, max: 0, level: "fresher" },
    openings: 3,
    skills: ["Bakery", "Food Preparation", "Morning Shift"],
    tags: ["Bakery", "Cafe", "Morning Shift"],
    description:
      "Fresh Oven Cafe is hiring Bakery Assistants for daily prep, baking support, packaging, and hygiene maintenance.",
    responsibilities: [
      "Assist bakers with preparation.",
      "Maintain ingredient stock.",
      "Follow hygiene and food safety standards.",
    ],
    company: {
      name: "Fresh Oven Cafe",
      logo: "/images/dashboard/company-logo1.svg",
      rating: 3.9,
      reviewsCount: 980,
      industry: "Cafe & Bakery",
      description:
        "Fresh Oven Cafe is a growing bakery and cafe brand with opportunities for freshers and trained bakery staff.",
    },
  },
  {
    title: "Tandoor Chef",
    category: "chef",
    jobType: "full_time",
    location: { city: "Delhi", state: "Delhi" },
    salary: { min: 25000, max: 38000, period: "monthly" },
    experience: { min: 1, max: 3, level: "experienced" },
    openings: 2,
    skills: ["Indian Cuisine", "Tandoor", "Kitchen Operations"],
    tags: ["Indian Cuisine", "Tandoor", "Urgent Hiring"],
    description:
      "Royal Spice Kitchen is looking for a Tandoor Chef experienced in Indian breads, kebabs, marination, and service prep.",
    responsibilities: [
      "Prepare tandoor items during service.",
      "Handle marination and mise en place.",
      "Maintain tandoor equipment and hygiene.",
    ],
    company: {
      name: "Royal Spice Kitchen",
      logo: "/images/dashboard/company-logo1.svg",
      rating: 4.0,
      reviewsCount: 1100,
      industry: "Restaurant",
      description:
        "Royal Spice Kitchen is known for Indian cuisine, fast-paced service, and strong kitchen training.",
    },
    isUrgent: true,
  },
];

await connectDB();

await Job.deleteMany({});
await Job.insertMany(jobs);

console.log(`Seeded ${jobs.length} jobs`);
process.exit(0);
