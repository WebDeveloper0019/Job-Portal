import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/connectDB.js";
import HelpArticle from "../models/HelpArticle.js";

const articles = [
  {
    title: "How candidates apply for a job or internship",
    slug: "candidate-apply-job-internship",
    summary: "Complete your profile, review the opportunity carefully and submit an application you can track.",
    category: "applications",
    audience: "candidate",
    keywords: ["apply for job", "internship application", "application status", "cannot apply"],
    content: "## Before you apply\n\nComplete the required profile information and keep your phone number, preferred location, experience and resume current. Recruiters use these details when reviewing your application.\n\n## Submit your application\n\n1. Sign in to your candidate account.\n2. Open an active job or internship.\n3. Review the employer, workplace, salary, eligibility and deadline.\n4. Select **Apply** and answer any screening questions honestly.\n5. Confirm the application.\n\n> Never pay a person who promises to guarantee selection.\n\n## Track the result\n\nOpen **Applications** in your candidate account. Each application keeps its latest status and recruiter updates in one place.",
    faqs: [
      { question: "Why is the Apply button unavailable?", answer: "The opportunity may be expired, filled, paused, outside its deadline, or your candidate profile may still need required information." },
      { question: "Can I edit an application after submitting it?", answer: "You cannot rewrite a submitted application, but you can keep your candidate profile and resume current for the recruiter." },
    ],
    seo: { title: "How to Apply for Jobs and Internships | KitchenJobs Help", description: "Learn how candidates submit and track KitchenJobs job and internship applications.", keywords: ["KitchenJobs application", "apply for kitchen job"], robotsIndex: true, robotsFollow: true },
  },
  {
    title: "How recruiters publish a job",
    slug: "recruiter-publish-job",
    summary: "Create a clear vacancy, submit it for moderation and understand exactly when the active period begins.",
    category: "recruiting",
    audience: "recruiter",
    keywords: ["post job", "publish vacancy", "job approval", "job expiry", "recruiter"],
    content: "## Prepare the vacancy\n\nBefore posting, confirm the role, workplace, salary range, experience, shift, openings and application deadline. Clear information improves candidate quality.\n\n## Create and submit the job\n\n1. Sign in to the recruiter account.\n2. Complete company and recruiter verification when requested.\n3. Select **Post a job**.\n4. Enter the vacancy information and screening questions.\n5. Preview the listing and submit it for review.\n\n## Approval and expiry\n\nThe listing is not public while moderation is pending. Its public active period begins after KitchenJobs approves it—not when the first draft was created. You can track the moderation and expiry state from the recruiter dashboard.",
    faqs: [
      { question: "Why is my job still pending?", answer: "KitchenJobs may still be reviewing the employer, workplace or vacancy information. Check the dashboard for any requested correction." },
      { question: "Can an admin extend the job?", answer: "Authorized KitchenJobs admins can extend an eligible listing when there is a valid operational reason." },
    ],
    seo: { title: "How Recruiters Publish Jobs | KitchenJobs Help", description: "A recruiter guide to creating, approving and activating a KitchenJobs vacancy.", keywords: ["post kitchen job", "KitchenJobs recruiter"], robotsIndex: true, robotsFollow: true },
  },
  {
    title: "Payment completed but your plan is not active",
    slug: "payment-completed-plan-not-active",
    summary: "Check a delayed payment safely, avoid duplicate charges and send support the correct information.",
    category: "billing",
    audience: "both",
    keywords: ["payment completed", "plan not active", "CCAvenue", "transaction processing", "charged"],
    content: "## Do not pay twice\n\nIf the bank shows a debit but KitchenJobs still shows the old plan, do not immediately create a second payment. The gateway or bank may still be confirming the transaction.\n\n## What to check\n\n- Wait a few minutes and refresh the billing or plan page.\n- Confirm that you returned to KitchenJobs after completing or cancelling the gateway flow.\n- Check the KitchenJobs transaction or order status.\n\n## Contact support safely\n\nCreate a private support request and include the **KitchenJobs order number**, payment date, amount and displayed status.\n\n> Never send a card number, CVV, UPI PIN, bank password or OTP. KitchenJobs support does not need them.",
    faqs: [
      { question: "Should I try another payment immediately?", answer: "No. First confirm whether the original order is still processing to avoid a duplicate payment." },
      { question: "What information should I send?", answer: "Send the KitchenJobs order number, date, amount and the status displayed in your account. Do not send banking credentials." },
    ],
    seo: { title: "Payment Complete but Plan Inactive | KitchenJobs Help", description: "Safe steps when a KitchenJobs payment is completed but the candidate or recruiter plan is not active.", keywords: ["KitchenJobs payment issue", "plan not active"], robotsIndex: true, robotsFollow: true },
  },
  {
    title: "Recognize fake job offers and payment scams",
    slug: "recognize-job-payment-scams",
    summary: "Identify suspicious hiring messages, protect private information and report fraud to KitchenJobs.",
    category: "safety",
    audience: "both",
    keywords: ["fraud", "fake job", "recruitment scam", "job fee", "report recruiter"],
    content: "## Common warning signs\n\nBe cautious when someone:\n\n- promises selection without a proper interview;\n- asks for an OTP, UPI PIN, CVV or bank password;\n- demands payment to a personal account;\n- uses pressure or threats to make you act immediately;\n- sends an offer from an unrelated or misspelled email address.\n\n## Protect yourself\n\nDo not share banking credentials or identity documents through unverified channels. Confirm the employer and job through the KitchenJobs listing and official company contact information.\n\n## Report the incident\n\nSave the job link, phone number and relevant evidence. Create a **Safety or fraud** support request so the authorized KitchenJobs team can investigate privately.",
    faqs: [
      { question: "Does KitchenJobs ask for my OTP or UPI PIN?", answer: "No. KitchenJobs support will never ask for an OTP, UPI PIN, CVV or banking password." },
      { question: "Can I attach evidence to a report?", answer: "Attachment support is planned. Until it is available, keep the evidence safe and describe what happened without exposing passwords or banking credentials." },
    ],
    seo: { title: "Avoid Fake Job Offers and Hiring Scams | KitchenJobs", description: "Learn the warning signs of fake kitchen job offers and how to report suspicious hiring activity.", keywords: ["fake job offer", "recruitment scam India"], robotsIndex: true, robotsFollow: true },
  },
];

await connectDB();
const reviewedAt = new Date();
for (const article of articles) {
  await HelpArticle.updateOne(
    { slug: article.slug },
    { $setOnInsert: { ...article, status: "published", publishedAt: reviewedAt, lastReviewedAt: reviewedAt } },
    { upsert: true, runValidators: true }
  );
}
console.log(`Help articles ready: ${articles.length} checked (existing articles were preserved).`);
await mongoose.disconnect();
