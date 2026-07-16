"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "kitchenjobs_candidate_language";
const SUPPORTED_LANGUAGES = ["en", "hinglish", "hi"];

const translations = {
  dashboard: {
    en: "Dashboard",
    hinglish: "Dashboard",
    hi: "\u0921\u0948\u0936\u092c\u094b\u0930\u094d\u0921",
  },
  applications: {
    en: "Applications",
    hinglish: "Applications",
    hi: "\u0906\u0935\u0947\u0926\u0928",
  },
  savedJobs: {
    en: "Saved Jobs",
    hinglish: "Saved Jobs",
    hi: "\u0938\u0947\u0935 \u0915\u0940 \u0939\u0941\u0908 jobs",
  },
  settings: {
    en: "Settings",
    hinglish: "Settings",
    hi: "\u0938\u0947\u091f\u093f\u0902\u0917\u094d\u0938",
  },
  plans: {
    en: "Plans",
    hinglish: "Plans",
    hi: "प्लान",
  },
  candidatePlansDescription: {
    en: "Applications and career tools",
    hinglish: "Applications aur career tools",
    hi: "Applications और career tools",
  },
  overviewRecommendations: {
    en: "Overview and recommendations",
    hinglish: "Overview aur job suggestions",
    hi: "\u0913\u0935\u0930\u0935\u094d\u092f\u0942 \u0914\u0930 job \u0938\u0941\u091d\u093e\u0935",
  },
  trackAppliedJobs: {
    en: "Track applied jobs",
    hinglish: "Apply ki hui jobs dekho",
    hi: "\u0905\u092a\u094d\u0932\u093e\u0908 \u0915\u0940 \u0939\u0941\u0908 jobs \u0926\u0947\u0916\u0947\u0902",
  },
  jobsToReviewLater: {
    en: "Jobs to review later",
    hinglish: "Baad me dekhne wali jobs",
    hi: "\u092c\u093e\u0926 \u092e\u0947\u0902 \u0926\u0947\u0916\u0928\u0947 \u0935\u093e\u0932\u0940 jobs",
  },
  privacyPreferences: {
    en: "Privacy and preferences",
    hinglish: "Privacy aur preferences",
    hi: "\u092a\u094d\u0930\u093e\u0907\u0935\u0947\u0938\u0940 \u0914\u0930 preferences",
  },
  candidateMenu: {
    en: "Candidate Menu",
    hinglish: "Candidate Menu",
    hi: "\u0915\u0948\u0902\u0921\u093f\u0921\u0947\u091f \u092e\u0947\u0928\u094d\u092f\u0942",
  },
  manageJobJourney: {
    en: "Manage your job journey",
    hinglish: "Apni job journey manage karo",
    hi: "\u0905\u092a\u0928\u0940 job journey \u092e\u0948\u0928\u0947\u091c \u0915\u0930\u0947\u0902",
  },
  viewProfile: {
    en: "View Profile",
    hinglish: "Profile dekho",
    hi: "\u092a\u094d\u0930\u094b\u092b\u093e\u0907\u0932 \u0926\u0947\u0916\u0947\u0902",
  },
  workspace: {
    en: "Workspace",
    hinglish: "Workspace",
    hi: "\u0915\u093e\u092e \u0915\u0940 \u091c\u0917\u0939",
  },
  applied: {
    en: "Applied",
    hinglish: "Applied",
    hi: "\u0905\u092a\u094d\u0932\u093e\u0908",
  },
  shortlisted: {
    en: "Shortlisted",
    hinglish: "Shortlisted",
    hi: "\u0936\u0949\u0930\u094d\u091f\u0932\u093f\u0938\u094d\u091f",
  },
  saved: {
    en: "Saved",
    hinglish: "Saved",
    hi: "\u0938\u0947\u0935",
  },
  welcomeBack: {
    en: "Welcome Back",
    hinglish: "Welcome Back",
    hi: "\u0935\u093e\u092a\u0938 \u0938\u094d\u0935\u093e\u0917\u0924 \u0939\u0948",
  },
  findNextJobLine1: {
    en: "Find Your Next",
    hinglish: "Apni Next",
    hi: "\u0905\u092a\u0928\u0940 \u0905\u0917\u0932\u0940",
  },
  findNextJobLine2: {
    en: "Kitchen Job",
    hinglish: "Kitchen Job dhoondo",
    hi: "Kitchen Job \u0922\u0942\u0902\u0922\u0947\u0902",
  },
  dashboardHeroDescription: {
    en: "Discover hospitality jobs, internships, and top companies that match your skills and career goals.",
    hinglish: "Apne skill aur career ke hisaab se hospitality jobs, internships aur companies dekho.",
    hi: "\u0905\u092a\u0928\u0947 skill \u0914\u0930 career \u0915\u0947 \u0939\u093f\u0938\u093e\u092c \u0938\u0947 hospitality jobs, internships \u0914\u0930 companies \u0926\u0947\u0916\u0947\u0902\u0964",
  },
  searchPlaceholder: {
    en: "Search chef, hotel, restaurant jobs...",
    hinglish: "Chef, hotel, restaurant jobs search karo...",
    hi: "Chef, hotel, restaurant jobs \u0916\u094b\u091c\u0947\u0902...",
  },
  search: {
    en: "Search",
    hinglish: "Search",
    hi: "\u0916\u094b\u091c\u0947\u0902",
  },
  completeProfile: {
    en: "Complete Profile",
    hinglish: "Profile complete karo",
    hi: "\u092a\u094d\u0930\u094b\u092b\u093e\u0907\u0932 \u092a\u0942\u0930\u0940 \u0915\u0930\u0947\u0902",
  },
  browseJobs: {
    en: "Browse Jobs",
    hinglish: "Jobs dekho",
    hi: "Jobs \u0926\u0947\u0916\u0947\u0902",
  },
  recommendedJobs: {
    en: "Recommended jobs for you",
    hinglish: "Aapke liye recommended jobs",
    hi: "\u0906\u092a\u0915\u0947 \u0932\u093f\u090f recommended jobs",
  },
  recommendedJobsDescription: {
    en: "Fresh hospitality roles matched with your profile",
    hinglish: "Aapki profile se match hoti fresh hospitality jobs",
    hi: "\u0906\u092a\u0915\u0940 profile \u0938\u0947 match \u0939\u094b\u0928\u0947 \u0935\u093e\u0932\u0940 fresh hospitality jobs",
  },
  language: {
    en: "Language",
    hinglish: "Language",
    hi: "\u092d\u093e\u0937\u093e",
  },
};


const translationOverrides = {
  dashboard: { en: "Dashboard", hinglish: "Dashboard", hi: "डैशबोर्ड" },
  applications: { en: "Applications", hinglish: "Applications", hi: "आवेदन" },
  savedJobs: { en: "Saved Jobs", hinglish: "Saved Jobs", hi: "सेव की हुई jobs" },
  settings: { en: "Settings", hinglish: "Settings", hi: "सेटिंग्स" },
  candidateSettings: { en: "Candidate Settings", hinglish: "Candidate Settings", hi: "कैंडिडेट सेटिंग्स" },
  accountSettings: { en: "Account Settings", hinglish: "Account Settings", hi: "अकाउंट सेटिंग्स" },
  settingsDescription: { en: "Manage your account, privacy, notifications and security preferences.", hinglish: "Account, privacy, notifications aur security manage karo.", hi: "अपना account, privacy, notifications और security manage करें।" },
  accountInformation: { en: "Account Information", hinglish: "Account Information", hi: "अकाउंट जानकारी" },
  updateBasicDetails: { en: "Update your basic account details.", hinglish: "Apni basic account details update karo.", hi: "अपनी basic account details update करें।" },
  fullName: { en: "Full Name", hinglish: "Full Name", hi: "पूरा नाम" },
  emailAddress: { en: "Email Address", hinglish: "Email Address", hi: "ईमेल एड्रेस" },
  mobileNumber: { en: "Mobile Number", hinglish: "Mobile Number", hi: "मोबाइल नंबर" },
  currentRole: { en: "Current Role", hinglish: "Current Role", hi: "मौजूदा काम" },
  security: { en: "Security", hinglish: "Security", hi: "सुरक्षा" },
  keepAccountSecure: { en: "Keep your candidate account secure.", hinglish: "Apna candidate account secure rakho.", hi: "अपना candidate account सुरक्षित रखें।" },
  changePassword: { en: "Change Password", hinglish: "Password badlo", hi: "पासवर्ड बदलें" },
  changePasswordText: { en: "Update your password regularly to keep your account safe.", hinglish: "Account safe rakhne ke liye password time par update karo.", hi: "Account सुरक्षित रखने के लिए password समय-समय पर update करें।" },
  updatePassword: { en: "Update Password", hinglish: "Password update karo", hi: "पासवर्ड update करें" },
  loginSessions: { en: "Login Sessions", hinglish: "Login Sessions", hi: "लॉगिन सेशन" },
  loggedInDevice: { en: "You are currently logged in on this device.", hinglish: "Aap abhi is device par logged in ho.", hi: "आप अभी इस device पर logged in हैं।" },
  manageSessions: { en: "Manage Sessions", hinglish: "Sessions manage karo", hi: "Sessions manage करें" },
  notifications: { en: "Notifications", hinglish: "Notifications", hi: "नोटिफिकेशन" },
  notificationSettingsText: { en: "Choose what updates you want to receive.", hinglish: "Kaunse updates chahiye choose karo.", hi: "कौनसे updates चाहिए, चुनें।" },
  jobAlerts: { en: "Job Alerts", hinglish: "Job Alerts", hi: "Job alerts" },
  jobAlertsText: { en: "Get notified when matching hospitality jobs are posted.", hinglish: "Matching hospitality jobs post hote hi alert milega.", hi: "Matching hospitality jobs post होते ही alert मिलेगा।" },
  interviewReminders: { en: "Interview Reminders", hinglish: "Interview reminders", hi: "इंटरव्यू reminders" },
  interviewRemindersText: { en: "Get reminders before scheduled interviews.", hinglish: "Interview se pehle reminder milega.", hi: "Interview से पहले reminder मिलेगा।" },
  privacy: { en: "Privacy", hinglish: "Privacy", hi: "प्राइवेसी" },
  privacyText: { en: "Control how recruiters and companies see your profile.", hinglish: "Recruiters aapki profile kaise dekhenge control karo.", hi: "Recruiters आपकी profile कैसे देखेंगे, control करें।" },
  profileVisibleRecruiters: { en: "Profile Visible to Recruiters", hinglish: "Profile recruiters ko dikhe", hi: "Profile recruiters को दिखे" },
  profileVisibleRecruitersText: { en: "Allow recruiters to discover your candidate profile.", hinglish: "Recruiters ko aapki candidate profile discover karne do.", hi: "Recruiters को आपकी candidate profile discover करने दें।" },
  dangerZone: { en: "Danger Zone", hinglish: "Danger Zone", hi: "सावधानी वाला भाग" },
  dangerZoneText: { en: "These actions are permanent and should be used carefully.", hinglish: "Ye actions permanent hain, dhyan se use karo.", hi: "ये actions permanent हैं, ध्यान से use करें।" },
  deleteAccount: { en: "Delete Account", hinglish: "Account delete karo", hi: "Account delete करें" },
  deleteAccountText: { en: "Permanently delete your account, applications, resume and profile information from KitchenJobs.", hinglish: "KitchenJobs se account, applications, resume aur profile permanently delete ho jayegi.", hi: "KitchenJobs से account, applications, resume और profile permanently delete हो जाएगी।" },
  deleteAccountText: {
    en: "Your account will be scheduled for deletion after 30 days. If you sign in again before that date, the deletion request will be cancelled automatically.",
    hinglish: "Aapka account 30 din baad delete ke liye schedule hoga. Agar 30 din ke andar login karoge to deletion cancel ho jayega.",
    hi: "आपका account 30 दिन बाद delete के लिए schedule होगा। अगर आप 30 दिन के अंदर login करेंगे तो deletion request अपने आप cancel हो जाएगी।",
  },
  deleteReasonPlaceholder: {
    en: "Optional: tell us why you are leaving",
    hinglish: "Optional: batao aap kyu ja rahe ho",
    hi: "Optional: बताएं आप account क्यों delete कर रहे हैं",
  },
  deleteAccountConfirm: {
    en: "Your account will be scheduled for deletion after 30 days. You can cancel it by signing in again before the deletion date. Continue?",
    hinglish: "Account 30 din baad delete ke liye schedule hoga. 30 din ke andar login karke cancel kar sakte ho. Continue?",
    hi: "Account 30 दिन बाद delete के लिए schedule होगा। 30 दिन के अंदर login करके आप cancel कर सकते हैं। Continue?",
  },
  deleteAccountError: {
    en: "Unable to schedule account deletion right now.",
    hinglish: "Abhi account deletion schedule nahi ho paya.",
    hi: "अभी account deletion schedule नहीं हो पाया।",
  },
  schedulingDeletion: {
    en: "Scheduling deletion...",
    hinglish: "Deletion schedule ho raha hai...",
    hi: "Deletion schedule हो रहा है...",
  },
  endSessionsConfirm: {
    en: "This will sign you out from this device and revoke current sessions. Continue?",
    hinglish: "Isse aap is device se logout ho jaoge aur current sessions revoke ho jayenge. Continue?",
    hi: "इससे आप इस device से logout हो जाएंगे और current sessions revoke हो जाएंगे। Continue?",
  },
  endingSessions: {
    en: "Ending sessions...",
    hinglish: "Sessions end ho rahe hain...",
    hi: "Sessions end हो रहे हैं...",
  },
  saveChanges: { en: "Save Changes", hinglish: "Changes save karo", hi: "Changes save करें" },
  saving: { en: "Saving...", hinglish: "Save ho raha hai...", hi: "Save हो रहा है..." },
  settingsSaved: { en: "Settings saved successfully.", hinglish: "Settings save ho gayi.", hi: "Settings successfully save हो गई।" },
  settingsSaveError: { en: "Unable to save settings.", hinglish: "Settings save nahi ho payi.", hi: "Settings save नहीं हो पाई।" },
  myNotifications: { en: "My Notifications", hinglish: "Meri Notifications", hi: "मेरी नोटिफिकेशन" },
  notificationsDescription: { en: "See interview reminders, application updates, and important account alerts.", hinglish: "Interview reminders, application updates aur important account alerts dekho.", hi: "Interview reminders, application updates और important account alerts देखें।" },
  backToDashboard: { en: "Back to Dashboard", hinglish: "Dashboard par wapas", hi: "Dashboard पर वापस" },
  resumeStudio: { en: "Resume Studio", hinglish: "Resume Studio", hi: "Resume Studio" },
  resumeHeroTitle: { en: "Build a hospitality resume that gets interviews", hinglish: "Aisa hospitality resume banao jo interview dilaye", hi: "ऐसा hospitality resume बनाएं जिससे interview मिले" },
  resumeHeroText: { en: "Choose a free template, edit your details, preview instantly, or use AI Resume Pro to improve your resume wording.", hinglish: "Free template choose karo, details edit karo, preview dekho, ya AI Resume Pro se wording improve karo.", hi: "Free template चुनें, details edit करें, preview देखें, या AI Resume Pro से wording improve करें।" },
  ready: { en: "Ready", hinglish: "Ready", hi: "तैयार" },
  resumeReadyText: { en: "Complete key sections for stronger recruiter response.", hinglish: "Recruiter response ke liye important sections complete karo.", hi: "Recruiter response बेहतर करने के लिए important sections complete करें।" },
  templateGallery: { en: "Template Gallery", hinglish: "Template Gallery", hi: "Template Gallery" },
  chooseResumeDesign: { en: "Choose a professional resume design", hinglish: "Professional resume design choose karo", hi: "Professional resume design चुनें" },
  resumeDesignText: { en: "Real preview thumbnails, instant live preview, and ATS-safe structure.", hinglish: "Real preview, live preview aur ATS-safe structure.", hi: "Real preview, live preview और ATS-safe structure।" },
  freeProTemplates: { en: "Free + PRO templates", hinglish: "Free + PRO templates", hi: "Free + PRO templates" },
  resumeDetails: { en: "Resume details", hinglish: "Resume details", hi: "Resume details" },
  resumeDetailsText: { en: "Start from your profile data, then edit anything you want.", hinglish: "Profile data se start karo, phir jo chaho edit karo.", hi: "Profile data से start करें, फिर जो चाहें edit करें।" },
  headline: { en: "Headline", hinglish: "Headline", hi: "Headline" },
  city: { en: "City", hinglish: "City", hi: "शहर" },
  phone: { en: "Phone", hinglish: "Phone", hi: "फोन" },
  email: { en: "Email", hinglish: "Email", hi: "ईमेल" },
  skillsComma: { en: "Skills, comma separated", hinglish: "Skills comma se alag karo", hi: "Skills comma से अलग लिखें" },
  professionalSummary: { en: "Professional summary", hinglish: "Professional summary", hi: "Professional summary" },
  languagesComma: { en: "Languages, comma separated", hinglish: "Languages comma se alag karo", hi: "Languages comma से अलग लिखें" },
  certificationsComma: { en: "Certifications, comma separated", hinglish: "Certifications comma se alag karo", hi: "Certifications comma से अलग लिखें" },
  experience: { en: "Experience", hinglish: "Experience", hi: "अनुभव" },
  role: { en: "Role", hinglish: "Role", hi: "काम / Role" },
  company: { en: "Company", hinglish: "Company", hi: "कंपनी" },
  duration: { en: "Duration", hinglish: "Duration", hi: "समय" },
  responsibilities: { en: "Responsibilities", hinglish: "Responsibilities", hi: "जिम्मेदारियां" },
  addExperience: { en: "Add experience", hinglish: "Experience add karo", hi: "Experience जोड़ें" },
  course: { en: "Course", hinglish: "Course", hi: "Course" },
  institute: { en: "Institute", hinglish: "Institute", hi: "Institute" },
  year: { en: "Year", hinglish: "Year", hi: "साल" },
  addEducation: { en: "Add education", hinglish: "Education add karo", hi: "Education जोड़ें" },
  profileStrength: { en: "Profile strength", hinglish: "Profile strength", hi: "Profile strength" },
  quickLinks: { en: "Quick links", hinglish: "Quick links", hi: "Quick links" },
  careerPreferences: { en: "Career preferences", hinglish: "Career preferences", hi: "Career preferences" },
  education: { en: "Education", hinglish: "Education", hi: "Education" },
  keySkills: { en: "Key skills", hinglish: "Key skills", hi: "Key skills" },
  workExperience: { en: "Work experience", hinglish: "Work experience", hi: "Work experience" },
  languagesCertifications: { en: "Languages & certifications", hinglish: "Languages & certifications", hi: "Languages और certificates" },
  profileSummary: { en: "Profile summary", hinglish: "Profile summary", hi: "Profile summary" },
  resume: { en: "Resume", hinglish: "Resume", hi: "Resume" },
  add: { en: "Add", hinglish: "Add", hi: "जोड़ें" },
  edit: { en: "Edit", hinglish: "Edit", hi: "Edit" },
  update: { en: "Update", hinglish: "Update", hi: "Update" },
  uploadResume: { en: "Upload resume", hinglish: "Resume upload karo", hi: "Resume upload करें" },
  updateResume: { en: "Update resume", hinglish: "Resume update karo", hi: "Resume update करें" },
  noResumeUploaded: { en: "No resume uploaded", hinglish: "Resume upload nahi hai", hi: "Resume upload नहीं है" },
  uploadProfilePhoto: { en: "Upload profile photo", hinglish: "Profile photo upload karo", hi: "Profile photo upload करें" },
  addProfileSummary: { en: "Add profile summary", hinglish: "Profile summary add karo", hi: "Profile summary जोड़ें" },
  addBirthday: { en: "Add birthday", hinglish: "Birthday add karo", hi: "Birthday जोड़ें" },
  addGender: { en: "Add gender", hinglish: "Gender add karo", hi: "Gender जोड़ें" },
  verifyMobile: { en: "Verify mobile", hinglish: "Mobile verify karo", hi: "Mobile verify करें" },
  photoUnderReview: { en: "New profile photo is under admin review. Your current approved photo will remain visible until approval.", hinglish: "Naya profile photo admin review me hai. Approval tak current approved photo dikhega.", hi: "नया profile photo admin review में है। Approval तक current approved photo दिखेगा।" },
  roleNotAdded: { en: "Role not added", hinglish: "Role add nahi hai", hi: "Role add नहीं है" },
  companyNotAdded: { en: "Company not added", hinglish: "Company add nahi hai", hi: "Company add नहीं है" },
  openResumeBuilder: { en: "Open resume builder", hinglish: "Resume builder kholo", hi: "Resume builder खोलें" },
  loadingProfile: { en: "Loading profile...", hinglish: "Profile load ho rahi hai...", hi: "Profile load हो रही है..." },
  language: { en: "Language", hinglish: "Language", hi: "भाषा" },
};

Object.assign(translations, translationOverrides);

Object.assign(translations, {
  totalApplications: { en: "Total Applications", hinglish: "Total Applications", hi: "कुल आवेदन" },
  interviews: { en: "Interviews", hinglish: "Interviews", hi: "इंटरव्यू" },
  offersReceived: { en: "Offers Received", hinglish: "Offers mile", hi: "मिले हुए offers" },
  searchJobCompany: { en: "Search job or company...", hinglish: "Job ya company search karo...", hi: "Job या company खोजें..." },
  loadingApplications: { en: "Loading applications", hinglish: "Applications load ho rahi hain", hi: "आवेदन load हो रहे हैं" },
  applicationsLoadError: { en: "Applications could not be loaded", hinglish: "Applications load nahi ho payi", hi: "आवेदन load नहीं हो पाए" },
  noApplicationsFound: { en: "No applications found", hinglish: "Koi application nahi mili", hi: "कोई आवेदन नहीं मिला" },
  viewJob: { en: "View Job", hinglish: "Job dekho", hi: "Job देखें" },
  tryAgain: { en: "Try again", hinglish: "Dobara try karo", hi: "दोबारा कोशिश करें" },
  browseMoreJobs: { en: "Browse More Jobs", hinglish: "Aur jobs dekho", hi: "और jobs देखें" },
  browseJobs: { en: "Browse Jobs", hinglish: "Jobs dekho", hi: "Jobs देखें" },
  searchSavedJobs: { en: "Search saved jobs...", hinglish: "Saved jobs search karo...", hi: "Saved jobs खोजें..." },
  recentlySaved: { en: "Recently Saved", hinglish: "Recently saved", hi: "हाल ही में save की गई" },
  salaryHighToLow: { en: "Salary High to Low", hinglish: "Salary high to low", hi: "Salary ज्यादा से कम" },
  location: { en: "Location", hinglish: "Location", hi: "लोकेशन" },
  yourSavedJobs: { en: "Your saved jobs", hinglish: "Aapki saved jobs", hi: "आपकी saved jobs" },
  jobsSavedLater: { en: "jobs saved for later.", hinglish: "jobs baad ke liye saved hain.", hi: "jobs बाद के लिए saved हैं।" },
  loadingSavedJobs: { en: "Loading saved jobs", hinglish: "Saved jobs load ho rahi hain", hi: "Saved jobs load हो रही हैं" },
  savedJobsLoadError: { en: "Saved jobs could not be loaded", hinglish: "Saved jobs load nahi ho payi", hi: "Saved jobs load नहीं हो पाईं" },
  noSavedJobsFound: { en: "No saved jobs found", hinglish: "Koi saved job nahi mili", hi: "कोई saved job नहीं मिली" },
  jobTip: { en: "Job Tip", hinglish: "Job Tip", hi: "Job सलाह" },
  exploreSimilarJobs: { en: "Explore Similar Jobs", hinglish: "Similar jobs dekho", hi: "मिलती-जुलती jobs देखें" },
});

Object.assign(translations, {
  candidateApplications: { en: "Candidate Applications", hinglish: "Candidate Applications", hi: "कैंडिडेट आवेदन" },
  myApplications: { en: "My Applications", hinglish: "Meri Applications", hi: "मेरे आवेदन" },
  applicationsDescription: { en: "Track your job applications, recruiter activity, interviews, and hiring progress in one place.", hinglish: "Apni job applications, recruiter activity, interviews aur hiring progress ek jagah dekho.", hi: "अपनी job applications, recruiter activity, interviews और hiring progress एक जगह देखें।" },
  all: { en: "All", hinglish: "Sabhi", hi: "सभी" },
  underReview: { en: "Under Review", hinglish: "Review me", hi: "रिव्यू में" },
  interview: { en: "Interview", hinglish: "Interview", hi: "इंटरव्यू" },
  offer: { en: "Offer", hinglish: "Offer", hi: "ऑफर" },
  viewed: { en: "Viewed", hinglish: "Viewed", hi: "देखा गया" },
  rejected: { en: "Rejected", hinglish: "Reject ho gaya", hi: "रिजेक्ट हुआ" },
  interviewScheduledStatus: { en: "Interview Scheduled", hinglish: "Interview scheduled", hi: "इंटरव्यू तय हुआ" },
  last30Days: { en: "Last 30 Days", hinglish: "Last 30 days", hi: "पिछले 30 दिन" },
  last7Days: { en: "Last 7 Days", hinglish: "Last 7 days", hi: "पिछले 7 दिन" },
  last3Months: { en: "Last 3 Months", hinglish: "Last 3 months", hi: "पिछले 3 महीने" },
  allTime: { en: "All Time", hinglish: "All time", hi: "सभी समय" },
  upcomingInterview: { en: "Upcoming Interview", hinglish: "Upcoming Interview", hi: "आने वाला इंटरव्यू" },
  noUpcomingInterview: { en: "No upcoming interview", hinglish: "Abhi koi upcoming interview nahi hai", hi: "अभी कोई आने वाला इंटरव्यू नहीं है" },
  interviewDetailsAppear: { en: "Interview details will appear here when scheduled.", hinglish: "Interview schedule hote hi details yahan dikhegi.", hi: "Interview schedule होते ही details यहाँ दिखेगी।" },
  openMeetingLink: { en: "Open Meeting Link", hinglish: "Meeting link kholo", hi: "Meeting link खोलें" },
  viewInterviewDetails: { en: "View Interview Details", hinglish: "Interview details dekho", hi: "Interview details देखें" },
  applicationHistory: { en: "Application History", hinglish: "Application History", hi: "आवेदन इतिहास" },
  recentApplicationsDescription: { en: "Recent applications with recruiter activity and progress.", hinglish: "Recent applications, recruiter activity aur progress dekho.", hi: "Recent applications, recruiter activity और progress देखें।" },
  fetchingApplications: { en: "Fetching your latest application and interview updates.", hinglish: "Latest application aur interview updates load ho rahe hain.", hi: "Latest application और interview updates load हो रहे हैं।" },
  startApplyingDescription: { en: "Start applying to hospitality jobs and track every update here.", hinglish: "Hospitality jobs par apply karo aur updates yahan track karo.", hi: "Hospitality jobs पर apply करें और updates यहाँ track करें।" },
  appliedOn: { en: "Applied on", hinglish: "Apply kiya", hi: "Apply किया" },
  joinInterview: { en: "Join Interview", hinglish: "Interview join karo", hi: "Interview join करें" },
  interviewScheduled: { en: "Interview Scheduled", hinglish: "Interview scheduled", hi: "इंटरव्यू तय हुआ" },
  dateTimeSharedSoon: { en: "Date/time will be shared soon", hinglish: "Date/time jald share hoga", hi: "Date/time जल्द share होगा" },
  recruiterNote: { en: "Recruiter note", hinglish: "Recruiter note", hi: "Recruiter note" },
  previous: { en: "Previous", hinglish: "Previous", hi: "पिछला" },
  next: { en: "Next", hinglish: "Next", hi: "अगला" },
});
const CandidateLanguageContext = createContext(null);

const normalizeLanguage = (value) => (SUPPORTED_LANGUAGES.includes(value) ? value : "en");

export function CandidateLanguageProvider({ children }) {
  const [language, setLanguageState] = useState("en");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setLanguageState(normalizeLanguage(localStorage.getItem(STORAGE_KEY)));
      } catch {
        setLanguageState("en");
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const setLanguage = (nextLanguage) => {
    const safeLanguage = normalizeLanguage(nextLanguage);
    setLanguageState(safeLanguage);
    try {
      localStorage.setItem(STORAGE_KEY, safeLanguage);
    } catch {
      // Ignore storage failures; language still changes for current session.
    }
  };

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t: (key) => translations[key]?.[language] || translations[key]?.en || key,
    }),
    [language]
  );

  return <CandidateLanguageContext.Provider value={value}>{children}</CandidateLanguageContext.Provider>;
}

export function useCandidateLanguage() {
  const context = useContext(CandidateLanguageContext);
  if (!context) {
    return {
      language: "en",
      setLanguage: () => {},
      t: (key) => translations[key]?.en || key,
    };
  }
  return context;
}

export function CandidateLanguageSwitcher({ compact = false }) {
  const { language, setLanguage, t } = useCandidateLanguage();
  const options = [
    { label: "EN", value: "en", title: "English" },
    { label: "हिं", value: "hi", title: "Hindi" },
    { label: "Hing", value: "hinglish", title: "Hinglish" },
  ];

  return (
    <div className="rounded-2xl border border-orange-100 bg-white p-1 shadow-sm" aria-label={t("language")}>
      {!compact ? <span className="sr-only">{t("language")}</span> : null}
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          title={option.title}
          onClick={() => setLanguage(option.value)}
          className={`h-9 rounded-xl px-2.5 text-xs font-black transition ${
            language === option.value ? "bg-[#F97316] text-white" : "text-slate-600 hover:bg-orange-50 hover:text-[#F97316]"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

