"use client";

import { createContext, useCallback, useContext, useEffect, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import {
  CANDIDATE_LOCALE_COOKIE,
  candidateDocumentLanguage,
  getCandidateLocaleFromPathname,
  localizeExperiencePath,
  normalizeCandidateLocale,
} from "@/lib/candidateLocale";
import { candidatePageTranslations } from "@/locales/candidatePageTranslations";

// Add a future candidate-facing language in this registry, its locale routing
// configuration, and its translation catalogue. The header UI stays unchanged.
export const CANDIDATE_LANGUAGE_OPTIONS = Object.freeze([
  { label: "English", code: "EN", value: "en" },
  { label: "हिंदी", code: "हिं", value: "hi" },
  { label: "Hinglish", code: "Hing", value: "hinglish" },
]);

const SUPPORTED_LANGUAGES = CANDIDATE_LANGUAGE_OPTIONS.map(({ value }) => value);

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
    en: "Discover kitchen jobs, training, and companies that match your skills and career goals.",
    hinglish: "Apne skill aur career ke hisaab se kitchen jobs, training aur companies dekho.",
    hi: "\u0905\u092a\u0928\u0947 skill \u0914\u0930 career \u0915\u0947 \u0939\u093f\u0938\u093e\u092c \u0938\u0947 kitchen jobs, training \u0914\u0930 companies \u0926\u0947\u0916\u0947\u0902\u0964",
  },
  searchPlaceholder: {
    en: "Search chef, cook, baker, helper jobs...",
    hinglish: "Chef, cook, baker, helper jobs search karo...",
    hi: "Chef, cook, baker, helper jobs \u0916\u094b\u091c\u0947\u0902...",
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
  home: { en: "Home", hinglish: "Home", hi: "होम" },
  candidateNavigation: { en: "Candidate navigation", hinglish: "Candidate navigation", hi: "कैंडिडेट नेविगेशन" },
  more: { en: "More", hinglish: "More", hi: "अन्य" },
  welcomeCandidate: { en: "Welcome, {{name}}", hinglish: "Welcome, {{name}}", hi: "स्वागत है, {{name}}" },
  dashboardNextStepTitle: { en: "Find the right job and keep moving forward", hinglish: "Sahi job dhoondo aur aage badhte raho", hi: "सही नौकरी खोजें और आगे बढ़ते रहें" },
  dashboardNextStepText: { en: "Search matching jobs, finish your profile, and track your latest applications from one clear place.", hinglish: "Matching jobs search karo, profile complete karo aur latest applications yahin track karo.", hi: "मिलती नौकरियां खोजें, प्रोफ़ाइल पूरी करें और हाल के आवेदनों को यहीं ट्रैक करें।" },
  findJobs: { en: "Find jobs", hinglish: "Jobs dhoondo", hi: "नौकरियां खोजें" },
  editProfile: { en: "Edit profile", hinglish: "Profile edit karo", hi: "प्रोफ़ाइल संपादित करें" },
  searchJobs: { en: "Search jobs", hinglish: "Jobs search karo", hi: "नौकरियां खोजें" },
  profileProgress: { en: "Profile progress", hinglish: "Profile progress", hi: "प्रोफ़ाइल की प्रगति" },
  profilePercentComplete: { en: "Profile {{percent}}% complete", hinglish: "Profile {{percent}}% complete", hi: "प्रोफ़ाइल {{percent}}% पूरी" },
  professionalHeadline: { en: "Professional headline", hinglish: "Professional headline", hi: "पेशेवर परिचय" },
  remainingProfileDetails: { en: "Remaining profile details", hinglish: "Bachi hui profile details", hi: "बाकी प्रोफ़ाइल विवरण" },
  addNext: { en: "Add next", hinglish: "Ab ye add karo", hi: "अब यह जोड़ें" },
  profileReady: { en: "Your profile is ready for recruiters.", hinglish: "Aapki profile recruiters ke liye ready hai.", hi: "आपकी प्रोफ़ाइल भर्तीकर्ताओं के लिए तैयार है।" },
  reviewProfile: { en: "Review profile", hinglish: "Profile review karo", hi: "प्रोफ़ाइल देखें" },
  helpfulNextStep: { en: "Helpful next step", hinglish: "Agla helpful step", hi: "अगला उपयोगी कदम" },
  resumeNextStepTitle: { en: "Keep your resume ready", hinglish: "Resume ready rakho", hi: "अपना रिज्यूमे तैयार रखें" },
  resumeNextStepText: { en: "Build, import, review, and download your resume in Resume Studio.", hinglish: "Resume Studio mein resume build, import, review aur download karo.", hi: "रिज्यूमे स्टूडियो में अपना रिज्यूमे बनाएं, इम्पोर्ट करें, जांचें और डाउनलोड करें।" },
  buildResume: { en: "Build resume", hinglish: "Resume banao", hi: "रिज्यूमे बनाएं" },
  savedCount: { en: "{{count}} saved", hinglish: "{{count}} saved", hi: "{{count}} सहेजी गई" },
  viewAllJobs: { en: "View all jobs", hinglish: "Saari jobs dekho", hi: "सभी नौकरियां देखें" },
  dashboardFriendlyError: { en: "We couldn't load your recommendations. Please try again.", hinglish: "Recommendations load nahi hui. Dobara try karo.", hi: "आपकी सुझाई नौकरियां लोड नहीं हो सकीं। फिर कोशिश करें।" },
  recentApplications: { en: "Recent applications", hinglish: "Recent applications", hi: "हाल के आवेदन" },
  recentApplicationsSimpleText: { en: "See the latest status of the jobs you applied for.", hinglish: "Apply ki hui jobs ka latest status dekho.", hi: "जिन नौकरियों के लिए आवेदन किया है उनकी नवीनतम स्थिति देखें।" },
  viewAllApplications: { en: "View all applications", hinglish: "Saari applications dekho", hi: "सभी आवेदन देखें" },
  noApplicationsYet: { en: "You haven't applied to any jobs yet", hinglish: "Aapne abhi kisi job par apply nahi kiya", hi: "आपने अभी किसी नौकरी के लिए आवेदन नहीं किया है" },
  noApplicationsNextStep: { en: "Explore jobs that match your skills and submit your first application.", hinglish: "Apne skills se matching jobs dekho aur pehli application bhejo.", hi: "अपने कौशल से मिलती नौकरियां देखें और पहला आवेदन भेजें।" },
  applicationFilters: { en: "Application filters", hinglish: "Application filters", hi: "आवेदन फ़िल्टर" },
  savedJobFilters: { en: "Saved job filters", hinglish: "Saved job filters", hi: "सहेजी नौकरी फ़िल्टर" },
  applicationsFriendlyError: { en: "We couldn't load your applications. Please try again.", hinglish: "Applications load nahi hui. Dobara try karo.", hi: "आपके आवेदन लोड नहीं हो सके। फिर कोशिश करें।" },
  savedJobsFriendlyError: { en: "We couldn't load your saved jobs. Please try again.", hinglish: "Saved jobs load nahi hui. Dobara try karo.", hi: "सहेजी नौकरियां लोड नहीं हो सकीं। फिर कोशिश करें।" },
  experienceEducation: { en: "Experience, internships and education", hinglish: "Experience, internships aur education", hi: "अनुभव, इंटर्नशिप और शिक्षा" },
  experienceEducationHelp: { en: "Open this step to add work, training, education, projects or student activities.", hinglish: "Work, training, education, projects ya student activities add karne ke liye kholo.", hi: "काम, प्रशिक्षण, शिक्षा, प्रोजेक्ट या छात्र गतिविधियां जोड़ने के लिए खोलें।" },
  improveResume: { en: "Improve and review", hinglish: "Improve aur review", hi: "सुधारें और जांचें" },
  improveResumeHelp: { en: "Optional ATS review and AI wording suggestions. AI will not invent your experience.", hinglish: "Optional ATS review aur AI wording suggestions. AI aapka experience invent nahi karega.", hi: "वैकल्पिक ATS जांच और AI लेखन सुझाव। AI आपका अनुभव नहीं बनाएगा।" },
  settingsFriendlyError: { en: "We couldn't load your account settings. Please try again.", hinglish: "Account settings load nahi hui. Dobara try karo.", hi: "अकाउंट सेटिंग्स लोड नहीं हो सकीं। फिर कोशिश करें।" },
  searchInternships: { en: "Search internships", hinglish: "Internships search karo", hi: "इंटर्नशिप खोजें" },
  internshipSearchPlaceholder: { en: "Search culinary, hotel, front office internships...", hinglish: "Culinary, hotel, front office internships search karo...", hi: "कुलिनरी, होटल, फ्रंट ऑफिस इंटर्नशिप खोजें..." },
  recommendedInternships: { en: "Recommended internships", hinglish: "Recommended internships", hi: "सुझाई गई इंटर्नशिप" },
  recommendedInternshipsDescription: { en: "Hospitality internships matched to your career stage and preferences.", hinglish: "Aapke career stage aur preferences se matching hospitality internships.", hi: "आपके करियर चरण और पसंद से मिलती हॉस्पिटैलिटी इंटर्नशिप।" },
  viewAllInternships: { en: "View all internships", hinglish: "Saari internships dekho", hi: "सभी इंटर्नशिप देखें" },
  findingInternships: { en: "Finding internships that fit your profile.", hinglish: "Aapki profile ke liye internships dhoondh rahe hain.", hi: "आपकी प्रोफ़ाइल के अनुसार इंटर्नशिप खोज रहे हैं।" },
  noRecommendedInternships: { en: "No matching internships yet", hinglish: "Abhi matching internships nahi hain", hi: "अभी मिलती इंटर्नशिप नहीं हैं" },
  noInternshipRecommendationsDescription: { en: "Explore all internships or update what you are looking for in your profile.", hinglish: "Saari internships dekho ya profile mein preference update karo.", hi: "सभी इंटर्नशिप देखें या प्रोफ़ाइल में अपनी पसंद अपडेट करें।" },
  exploreInternships: { en: "Explore internships", hinglish: "Internships dekho", hi: "इंटर्नशिप देखें" },
  internshipOpportunity: { en: "Internship", hinglish: "Internship", hi: "इंटर्नशिप" },
  jobOpportunity: { en: "Job", hinglish: "Job", hi: "नौकरी" },
  internshipApplication: { en: "Internship application", hinglish: "Internship application", hi: "इंटर्नशिप आवेदन" },
  jobApplication: { en: "Job application", hinglish: "Job application", hi: "नौकरी आवेदन" },
  opportunityTypeFilter: { en: "Opportunity type", hinglish: "Opportunity type", hi: "अवसर का प्रकार" },
  allOpportunities: { en: "All", hinglish: "Sabhi", hi: "सभी" },
  viewInternship: { en: "View internship", hinglish: "Internship dekho", hi: "इंटर्नशिप देखें" },
  whatAreYouLookingFor: { en: "What are you looking for?", hinglish: "Aap kya dhoondh rahe ho?", hi: "आप क्या खोज रहे हैं?" },
  opportunityPreferenceHelp: { en: "Choose one or more. This helps prioritize jobs and internships on your dashboard.", hinglish: "Ek ya zyada choose karo. Isse dashboard par jobs aur internships prioritize hongi.", hi: "एक या अधिक चुनें। इससे डैशबोर्ड पर नौकरियां और इंटर्नशिप प्राथमिकता से दिखेंगी।" },
  savedOpportunities: { en: "Saved jobs and internships", hinglish: "Saved jobs aur internships", hi: "सहेजी नौकरियां और इंटर्नशिप" },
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
  currentPassword: { en: "Current password", hinglish: "Current password", hi: "मौजूदा पासवर्ड" },
  newPassword: { en: "New password", hinglish: "Naya password", hi: "नया पासवर्ड" },
  confirmNewPassword: { en: "Confirm new password", hinglish: "Naya password confirm karo", hi: "नए पासवर्ड की पुष्टि करें" },
  passwordRequirements: { en: "Use 8–72 characters with uppercase, lowercase, a number and a special character.", hinglish: "8–72 characters mein uppercase, lowercase, number aur special character use karo.", hi: "8–72 अक्षर रखें और बड़े अक्षर, छोटे अक्षर, संख्या तथा विशेष चिह्न शामिल करें।" },
  passwordsDoNotMatch: { en: "New passwords do not match.", hinglish: "Dono naye passwords match nahi karte.", hi: "दोनों नए पासवर्ड मेल नहीं खाते।" },
  currentPasswordIncorrect: { en: "Your current password is incorrect.", hinglish: "Current password sahi nahi hai.", hi: "आपका मौजूदा पासवर्ड गलत है।" },
  passwordReuseNotAllowed: { en: "Choose a password different from your current password.", hinglish: "Current password se alag password choose karo.", hi: "मौजूदा पासवर्ड से अलग पासवर्ड चुनें।" },
  passwordChangeError: { en: "Unable to change your password right now.", hinglish: "Abhi password change nahi ho paaya.", hi: "अभी पासवर्ड बदला नहीं जा सका।" },
  saveNewPassword: { en: "Save new password", hinglish: "Naya password save karo", hi: "नया पासवर्ड सेव करें" },
  changingPassword: { en: "Changing password...", hinglish: "Password change ho raha hai...", hi: "पासवर्ड बदला जा रहा है..." },
  googlePasswordOtpHelp: { en: "Use the temporary password sent in your Google registration email, or verify your registered mobile number with OTP.", hinglish: "Google registration email ka temporary password use karo, ya registered mobile number ko OTP se verify karo.", hi: "Google पंजीकरण ईमेल में भेजे गए अस्थायी पासवर्ड का उपयोग करें, या पंजीकृत मोबाइल नंबर को OTP से सत्यापित करें।" },
  useTemporaryPassword: { en: "Use temporary password", hinglish: "Temporary password use karo", hi: "अस्थायी पासवर्ड उपयोग करें" },
  useMobileOtp: { en: "Verify with mobile OTP", hinglish: "Mobile OTP se verify karo", hi: "मोबाइल OTP से सत्यापित करें" },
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
    en: "This will sign you out and revoke every login session on all devices. Continue?",
    hinglish: "Isse aap logout ho jaoge aur sabhi devices ke login sessions revoke ho jayenge. Continue?",
    hi: "इससे आप लॉग आउट हो जाएंगे और सभी डिवाइस के लॉगिन सत्र रद्द हो जाएंगे। जारी रखें?",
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
Object.assign(translations, candidatePageTranslations);
Object.assign(translations, {
  noticePeriodDays: { en: "Number of days", hi: "दिनों की संख्या", hinglish: "Kitne din" },
  immediate: { en: "Immediate", hi: "तुरंत", hinglish: "Immediate" },
  totalExperienceYears: { en: "Total experience (years)", hi: "कुल अनुभव (वर्षों में)", hinglish: "Total experience (years)" },
  reportingTo: { en: "Reporting To", hi: "किसे रिपोर्ट करते थे", hinglish: "Reporting To" },
  educationBoard: { en: "Board", hi: "बोर्ड", hinglish: "Board" },
  courseUniversity: { en: "Course University", hi: "कोर्स विश्वविद्यालय", hinglish: "Course University" },
  languageName: { en: "Language", hi: "भाषा", hinglish: "Language" },
  fluencyLevel: { en: "Fluency level", hi: "बोलने की दक्षता", hinglish: "Fluency level" },
  addLanguage: { en: "Add another language", hi: "एक और भाषा जोड़ें", hinglish: "Aur language add karo" },
  removeLanguage: { en: "Remove language {{number}}", hi: "भाषा {{number}} हटाएं", hinglish: "Language {{number}} remove karo" },
  conversational: { en: "Conversational", hi: "बातचीत योग्य", hinglish: "Conversational" },
  professional: { en: "Professional", hi: "पेशेवर", hinglish: "Professional" },
  native: { en: "Native", hi: "मातृभाषा", hinglish: "Native" },
  openToLiveInText: {
    en: "Applies only when the employer provides accommodation for the live-in job.",
    hi: "यह विकल्प केवल तभी लागू होता है जब नियोक्ता नौकरी के साथ रहने की सुविधा देता है।",
    hinglish: "Ye sirf tab apply hota hai jab employer live-in job ke saath accommodation deta hai.",
  },
  cleanSalaryRange: {
    en: "Enter any minimum and maximum amount so recruiters can match you correctly.",
    hi: "सही मिलान के लिए कोई भी न्यूनतम और अधिकतम वेतन राशि दर्ज करें।",
    hinglish: "Sahi matching ke liye koi bhi minimum aur maximum salary amount enter karo.",
  },
  salaryAmountText: {
    en: "Enter the exact amount and select whether it is monthly or yearly.",
    hi: "सटीक राशि दर्ज करें और मासिक या वार्षिक चुनें।",
    hinglish: "Exact amount enter karo aur monthly ya yearly choose karo.",
  },
});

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
  hired: { en: "Hired", hinglish: "Hire ho gaya", hi: "नियुक्त" },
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
  jobs: { en: "Jobs", hinglish: "Jobs", hi: "नौकरियां" },
  internships: { en: "Internships", hinglish: "Internships", hi: "इंटर्नशिप" },
  companies: { en: "Companies", hinglish: "Companies", hi: "कंपनियां" },
  resources: { en: "Resources", hinglish: "Resources", hi: "संसाधन" },
  popularRoles: { en: "Popular Roles", hinglish: "Popular Roles", hi: "लोकप्रिय भूमिकाएं" },
  popularInternships: { en: "Popular Internships", hinglish: "Popular Internships", hi: "लोकप्रिय इंटर्नशिप" },
  browseAllJobs: { en: "Browse All Jobs", hinglish: "Saari jobs dekho", hi: "सभी नौकरियां देखें" },
  browseAllInternships: { en: "Browse All Internships", hinglish: "Saari internships dekho", hi: "सभी इंटर्नशिप देखें" },
  viewHiringCompanies: { en: "View Hiring Companies", hinglish: "Hiring companies dekho", hi: "भर्ती करने वाली कंपनियां देखें" },
  topHotels: { en: "Top Hotels", hinglish: "Top Hotels", hi: "शीर्ष होटल" },
  restaurants: { en: "Restaurants", hinglish: "Restaurants", hi: "रेस्तरां" },
  cloudKitchens: { en: "Cloud Kitchens", hinglish: "Cloud Kitchens", hi: "क्लाउड किचन" },
  cafesBakeries: { en: "Cafes & Bakeries", hinglish: "Cafes aur Bakeries", hi: "कैफे और बेकरी" },
  hiringCompanies: { en: "Hiring Companies", hinglish: "Hiring Companies", hi: "भर्ती करने वाली कंपनियां" },
  careerGuide: { en: "Career Guide", hinglish: "Career Guide", hi: "करियर मार्गदर्शिका" },
  resumeTips: { en: "Resume Tips", hinglish: "Resume Tips", hi: "रिज्यूमे सुझाव" },
  interviewTips: { en: "Interview Tips", hinglish: "Interview Tips", hi: "इंटरव्यू सुझाव" },
  blog: { en: "Blog", hinglish: "Blog", hi: "ब्लॉग" },
  contactUs: { en: "Contact Us", hinglish: "Contact karo", hi: "संपर्क करें" },
  loading: { en: "Loading", hinglish: "Load ho raha hai", hi: "लोड हो रहा है" },
  pleaseWait: { en: "Please wait", hinglish: "Thoda wait karo", hi: "कृपया प्रतीक्षा करें" },
  logout: { en: "Logout", hinglish: "Logout", hi: "लॉगआउट" },
  openMessages: { en: "Open messages", hinglish: "Messages kholo", hi: "संदेश खोलें" },
  openCandidateMenu: { en: "Open candidate profile menu", hinglish: "Candidate profile menu kholo", hi: "कैंडिडेट प्रोफाइल मेन्यू खोलें" },
  closeCandidateMenu: { en: "Close candidate menu", hinglish: "Candidate menu band karo", hi: "कैंडिडेट मेन्यू बंद करें" },
  searchJobsLabel: { en: "Search jobs by role, skill, or company", hinglish: "Role, skill ya company se jobs search karo", hi: "भूमिका, कौशल या कंपनी से नौकरी खोजें" },
  discoveryRecommendations: { en: "Complete your profile for personalized matches. Showing popular recent jobs for now.", hinglish: "Personalized matches ke liye profile complete karo. Abhi popular recent jobs dikh rahi hain.", hi: "व्यक्तिगत मिलान के लिए अपनी प्रोफाइल पूरी करें। अभी लोकप्रिय नई नौकरियां दिखाई जा रही हैं।" },
  previousRecommendedJobs: { en: "Show previous recommended jobs", hinglish: "Pichhli recommended jobs dikhao", hi: "पिछली सुझाई गई नौकरियां दिखाएं" },
  nextRecommendedJobs: { en: "Show next recommended jobs", hinglish: "Agli recommended jobs dikhao", hi: "अगली सुझाई गई नौकरियां दिखाएं" },
  loadingRecommendations: { en: "Loading recommendations", hinglish: "Recommendations load ho rahi hain", hi: "सुझाव लोड हो रहे हैं" },
  findingJobs: { en: "Finding fresh hospitality jobs for your profile.", hinglish: "Aapki profile ke liye fresh hospitality jobs mil rahi hain.", hi: "आपकी प्रोफाइल के लिए नई हॉस्पिटैलिटी नौकरियां खोजी जा रही हैं।" },
  recommendationsLoadError: { en: "Recommendations could not be loaded", hinglish: "Recommendations load nahi ho payi", hi: "सुझाव लोड नहीं हो सके" },
  noRecommendedJobs: { en: "No recommended jobs yet", hinglish: "Abhi recommended jobs nahi hain", hi: "अभी कोई सुझाई गई नौकरी नहीं है" },
  noRecommendationsDescription: { en: "Browse all jobs while KitchenJobs learns more about your profile.", hinglish: "KitchenJobs aapki profile samajh raha hai, tab tak saari jobs dekho.", hi: "जब तक KitchenJobs आपकी प्रोफाइल को बेहतर समझता है, सभी नौकरियां देखें।" },
  match: { en: "match", hinglish: "match", hi: "मिलान" },
  perMonth: { en: "per month", hinglish: "har mahine", hi: "प्रति माह" },
  companyRating: { en: "company rating", hinglish: "company rating", hi: "कंपनी रेटिंग" },
  activelyHiring: { en: "Actively hiring", hinglish: "Active hiring chal rahi hai", hi: "सक्रिय भर्ती" },
  viewJobDetails: { en: "View job details", hinglish: "Job details dekho", hi: "नौकरी का विवरण देखें" },
  view: { en: "View", hinglish: "Dekho", hi: "देखें" },
  careerInsights: { en: "Career Insights", hinglish: "Career Insights", hi: "करियर मार्गदर्शन" },
  careerInsightsDescription: { en: "Grow your hospitality career with expert guidance", hinglish: "Expert guidance se hospitality career grow karo", hi: "विशेषज्ञ मार्गदर्शन से अपना हॉस्पिटैलिटी करियर आगे बढ़ाएं" },
  hospitalityCareerGuide: { en: "Hospitality Career Guide", hinglish: "Hospitality Career Guide", hi: "हॉस्पिटैलिटी करियर मार्गदर्शिका" },
  hospitalityCareerGuideText: { en: "Learn how to grow from commis chef to executive chef.", hinglish: "Commis chef se executive chef tak grow karna seekho.", hi: "कॉमी शेफ से एग्जीक्यूटिव शेफ तक आगे बढ़ना सीखें।" },
  resumeImprovementTips: { en: "Resume Improvement Tips", hinglish: "Resume improve karne ke tips", hi: "रिज्यूमे सुधार सुझाव" },
  resumeImprovementText: { en: "Make your resume stand out to recruiters.", hinglish: "Apna resume recruiters ke liye standout banao.", hi: "अपने रिज्यूमे को भर्तीकर्ताओं के सामने प्रभावशाली बनाएं।" },
  interviewPreparation: { en: "Interview Preparation", hinglish: "Interview ki taiyari", hi: "इंटरव्यू की तैयारी" },
  interviewPreparationText: { en: "Get ready for hotel and restaurant interviews.", hinglish: "Hotel aur restaurant interviews ke liye ready ho jao.", hi: "होटल और रेस्तरां इंटरव्यू के लिए तैयारी करें।" },
});

// Hindi is intentionally fully translated; Hinglish keeps familiar product and job terms.
Object.assign(translations, {
  home: { en: "Home", hinglish: "Home", hi: "मुख्य पृष्ठ" },
  dashboard: { en: "Dashboard", hinglish: "Dashboard", hi: "मुख्य पृष्ठ" },
  candidateNavigation: { en: "Candidate navigation", hinglish: "Candidate navigation", hi: "उम्मीदवार के विकल्प" },
  candidateMenu: { en: "Candidate Menu", hinglish: "Candidate Menu", hi: "उम्मीदवार विकल्प" },
  more: { en: "More", hinglish: "More", hi: "और विकल्प" },
  welcomeCandidate: { en: "Welcome, {{name}}", hinglish: "Welcome, {{name}}", hi: "नमस्ते, {{name}}" },
  savedJobs: { en: "Saved Jobs", hinglish: "Saved Jobs", hi: "सहेजी गई नौकरियां" },
  candidatePlansDescription: { en: "Applications and career tools", hinglish: "Applications aur career tools", hi: "आवेदन और करियर उपकरण" },
  overviewRecommendations: { en: "Overview and recommendations", hinglish: "Overview aur job suggestions", hi: "जानकारी और नौकरी सुझाव" },
  trackAppliedJobs: { en: "Track applied jobs", hinglish: "Apply ki hui jobs dekho", hi: "आवेदन की गई नौकरियां देखें" },
  jobsToReviewLater: { en: "Jobs to review later", hinglish: "Baad me dekhne wali jobs", hi: "बाद में देखने के लिए नौकरियां" },
  privacyPreferences: { en: "Privacy and preferences", hinglish: "Privacy aur preferences", hi: "गोपनीयता और प्राथमिकताएं" },
  manageJobJourney: { en: "Manage your job journey", hinglish: "Apni job journey manage karo", hi: "अपनी नौकरी की यात्रा संभालें" },
  findNextJobLine2: { en: "Kitchen Job", hinglish: "Kitchen Job dhoondo", hi: "किचन नौकरी खोजें" },
  dashboardHeroDescription: { en: "Discover kitchen jobs, training, and companies that match your skills and career goals.", hinglish: "Apne skill aur career ke hisaab se kitchen jobs, training aur companies dekho.", hi: "अपने कौशल और करियर लक्ष्य के अनुसार किचन नौकरियां, प्रशिक्षण और कंपनियां खोजें।" },
  searchPlaceholder: { en: "Search chef, cook, baker, helper jobs...", hinglish: "Chef, cook, baker, helper jobs search karo...", hi: "शेफ, कुक, बेकर और हेल्पर की नौकरियां खोजें..." },
  browseJobs: { en: "Browse Jobs", hinglish: "Jobs dekho", hi: "नौकरियां देखें" },
  recommendedJobs: { en: "Recommended jobs for you", hinglish: "Aapke liye recommended jobs", hi: "आपके लिए सुझाई गई नौकरियां" },
  recommendedJobsDescription: { en: "Fresh hospitality roles matched with your profile", hinglish: "Aapki profile se match hoti fresh hospitality jobs", hi: "आपकी प्रोफ़ाइल से मेल खाने वाली नई हॉस्पिटैलिटी नौकरियां" },
  applicationsDescription: { en: "Track your job applications, recruiter activity, interviews, and hiring progress in one place.", hinglish: "Apni job applications, recruiter activity, interviews aur hiring progress ek jagah dekho.", hi: "अपने नौकरी आवेदन, भर्तीकर्ता गतिविधि, साक्षात्कार और भर्ती की प्रगति एक ही जगह देखें।" },
  offersReceived: { en: "Offers Received", hinglish: "Offers mile", hi: "प्राप्त प्रस्ताव" },
  searchJobCompany: { en: "Search job or company...", hinglish: "Job ya company search karo...", hi: "नौकरी या कंपनी खोजें..." },
  interviewDetailsAppear: { en: "Interview details will appear here when scheduled.", hinglish: "Interview schedule hote hi details yahan dikhegi.", hi: "साक्षात्कार तय होने पर उसका विवरण यहां दिखाई देगा।" },
  viewInterviewDetails: { en: "View Interview Details", hinglish: "Interview details dekho", hi: "साक्षात्कार विवरण देखें" },
  recentApplicationsDescription: { en: "Recent applications with recruiter activity and progress.", hinglish: "Recent applications, recruiter activity aur progress dekho.", hi: "हाल के आवेदन, भर्तीकर्ता गतिविधि और प्रगति देखें।" },
  appliedOn: { en: "Applied on", hinglish: "Apply kiya", hi: "आवेदन किया" },
  recruiterNote: { en: "Recruiter note", hinglish: "Recruiter note", hi: "भर्तीकर्ता टिप्पणी" },
  match: { en: "match", hinglish: "match", hi: "मेल" },
  settingsDescription: { en: "Manage your account, privacy and security preferences.", hinglish: "Account, privacy aur security manage karo.", hi: "अपना खाता, गोपनीयता और सुरक्षा प्राथमिकताएं संभालें।" },
  applied: { en: "Applied", hinglish: "Applied", hi: "आवेदन किया" },
  loadingApplications: { en: "Loading applications", hinglish: "Applications load ho rahi hain", hi: "आवेदन लोड हो रहे हैं" },
  viewJob: { en: "View Job", hinglish: "Job dekho", hi: "नौकरी देखें" },
  notifications: { en: "Notifications", hinglish: "Notifications", hi: "सूचनाएं" },
  logout: { en: "Logout", hinglish: "Logout", hi: "बाहर निकलें" },
  roleNotAdded: { en: "Role not added", hinglish: "Role add nahi hai", hi: "काम की भूमिका नहीं जोड़ी गई" },
  openCandidateMenu: { en: "Open candidate profile menu", hinglish: "Candidate profile menu kholo", hi: "उम्मीदवार प्रोफ़ाइल विकल्प खोलें" },
  closeCandidateMenu: { en: "Close candidate menu", hinglish: "Candidate menu band karo", hi: "उम्मीदवार विकल्प बंद करें" },
  viewApplication: { en: "View Application", hinglish: "Application dekho", hi: "आवेदन देखें" },
  dashboardLoadError: { en: "Unable to load your dashboard.", hinglish: "Dashboard load nahi ho saka.", hi: "आपका डैशबोर्ड लोड नहीं हो सका।" },
  withdrawReasonPrompt: { en: "Optional: tell the recruiter why you are withdrawing this application.", hinglish: "Optional: recruiter ko batao ki application kyun withdraw kar rahe ho.", hi: "वैकल्पिक: भर्तीकर्ता को बताएं कि आप यह आवेदन क्यों वापस ले रहे हैं।" },
  withdrawConfirm: { en: "Withdraw your application for {{job}}? This cannot be undone.", hinglish: "{{job}} ki application withdraw karein? Isse undo nahi kiya ja sakta.", hi: "{{job}} के लिए अपना आवेदन वापस लें? इसे बाद में बदला नहीं जा सकता।" },
  withdrawApplicationError: { en: "Unable to withdraw application.", hinglish: "Application withdraw nahi ho saki.", hi: "आवेदन वापस नहीं लिया जा सका।" },
  removeSavedJobError: { en: "Unable to remove saved job.", hinglish: "Saved job remove nahi ho saki.", hi: "सहेजी गई नौकरी हटाई नहीं जा सकी।" },
  jobUnavailableReason: { en: "This job is closed, filled, expired, or no longer approved.", hinglish: "Ye job close, fill, expire ya approve nahi rahi hai.", hi: "यह नौकरी बंद, भरी हुई, समाप्त या अब स्वीकृत नहीं है।" },
  yourName: { en: "Your Name", hinglish: "Aapka naam", hi: "आपका नाम" },
  candidate: { en: "Candidate", hinglish: "Candidate", hi: "उम्मीदवार" },
  hospitalityProfessional: { en: "Hospitality Professional", hinglish: "Hospitality professional", hi: "हॉस्पिटैलिटी पेशेवर" },
  phoneNumber: { en: "Phone number", hinglish: "Phone number", hi: "फोन नंबर" },
  profile: { en: "Profile", hinglish: "Profile", hi: "प्रोफ़ाइल" },
  certifications: { en: "Certifications", hinglish: "Certifications", hi: "प्रमाणपत्र" },
  resumeSummaryPlaceholder: { en: "Add a short summary about your hospitality experience, strengths and career goal.", hinglish: "Apne hospitality experience, strengths aur career goal ka short summary add karo.", hi: "अपने हॉस्पिटैलिटी अनुभव, खूबियों और करियर लक्ष्य का संक्षिप्त सारांश जोड़ें।" },
  keyResponsibilitiesPlaceholder: { en: "Add your key responsibilities and achievements.", hinglish: "Apni main responsibilities aur achievements add karo.", hi: "अपनी मुख्य जिम्मेदारियां और उपलब्धियां जोड़ें।" },
  courseQualification: { en: "Course / Qualification", hinglish: "Course / Qualification", hi: "पाठ्यक्रम / योग्यता" },
  prepareCheckoutError: { en: "Unable to prepare checkout.", hinglish: "Checkout prepare nahi ho saka.", hi: "चेकआउट तैयार नहीं हो सका।" },
  startCheckoutError: { en: "Unable to start checkout.", hinglish: "Checkout start nahi ho saka.", hi: "चेकआउट शुरू नहीं हो सका।" },
  couponCode: { en: "Coupon code", hinglish: "Coupon code", hi: "कूपन कोड" },
  launchCouponHelp: { en: "The launch coupon gives the first 100 eligible candidates one month of Premium free. It does not auto-renew.", hinglish: "Launch coupon se pehle 100 eligible candidates ko ek month Premium free milega. Yeh auto-renew nahi hoga.", hi: "लॉन्च कूपन से पहले 100 पात्र उम्मीदवारों को एक महीने का Premium मुफ़्त मिलेगा। यह अपने आप रिन्यू नहीं होगा।" },
  redeemCoupon: { en: "Redeem coupon", hinglish: "Coupon redeem karein", hi: "कूपन इस्तेमाल करें" },
  redeemingCoupon: { en: "Redeeming...", hinglish: "Redeem ho raha hai...", hi: "कूपन लागू हो रहा है..." },
  couponRedeemed: { en: "Coupon redeemed. Premium is active for one month.", hinglish: "Coupon redeem ho gaya. Premium ek month ke liye active hai.", hi: "कूपन लागू हो गया। Premium एक महीने के लिए सक्रिय है।" },
  couponRedeemError: { en: "Unable to redeem this coupon.", hinglish: "Yeh coupon redeem nahi ho saka.", hi: "यह कूपन लागू नहीं हो सका।" },
  launchCouponPremiumMonthlyOnly: { en: "This launch coupon is only for the monthly Candidate Premium plan.", hinglish: "Yeh launch coupon sirf monthly Candidate Premium plan ke liye hai.", hi: "यह लॉन्च कूपन केवल मासिक Candidate Premium योजना के लिए है।" },
  invalidPaymentGateway: { en: "Payment gateway address is invalid.", hinglish: "Payment gateway address sahi nahi hai.", hi: "भुगतान गेटवे का पता अमान्य है।" },
  incompletePaymentDetails: { en: "Payment gateway details are incomplete.", hinglish: "Payment gateway details complete nahi hain.", hi: "भुगतान गेटवे का विवरण अधूरा है।" },
  candidatePlansLoadError: { en: "Unable to load candidate plans.", hinglish: "Candidate plans load nahi ho sake.", hi: "उम्मीदवार योजनाएं लोड नहीं हो सकीं।" },
  candidateProfileLoadError: { en: "Unable to load candidate profile.", hinglish: "Candidate profile load nahi ho saki.", hi: "उम्मीदवार प्रोफ़ाइल लोड नहीं हो सकी।" },
  salaryRangeValidation: { en: "Maximum expected salary must be higher than minimum expected salary.", hinglish: "Maximum expected salary minimum salary se zyada honi chahiye.", hi: "अधिकतम अपेक्षित वेतन न्यूनतम अपेक्षित वेतन से अधिक होना चाहिए।" },
  birthdayFutureValidation: { en: "Birthday cannot be in the future.", hinglish: "Birthday future date nahi ho sakti.", hi: "जन्मतिथि भविष्य की नहीं हो सकती।" },
  workDateValidation: { en: "Work end date cannot be earlier than the start date.", hinglish: "Work end date start date se pehle nahi ho sakti.", hi: "कार्य समाप्ति तिथि प्रारंभ तिथि से पहले नहीं हो सकती।" },
  educationDateValidation: { en: "Education end year cannot be earlier than the start year.", hinglish: "Education end year start year se pehle nahi ho sakta.", hi: "शिक्षा समाप्ति वर्ष प्रारंभ वर्ष से पहले नहीं हो सकता।" },
  profileSaveError: { en: "Unable to save profile changes.", hinglish: "Profile changes save nahi ho sake.", hi: "प्रोफ़ाइल बदलाव सहेजे नहीं जा सके।" },
  sessionExpiredLogin: { en: "Your session expired. Please login again.", hinglish: "Aapka session expire ho gaya. Dobara login karein.", hi: "आपका सत्र समाप्त हो गया। कृपया दोबारा लॉगिन करें।" },
  profileImageUploadError: { en: "Unable to upload profile image.", hinglish: "Profile image upload nahi ho saki.", hi: "प्रोफ़ाइल चित्र अपलोड नहीं हो सका।" },
  resumeUploadError: { en: "Unable to upload resume.", hinglish: "Resume upload nahi ho saka.", hi: "रिज्यूमे अपलोड नहीं हो सका।" },
  resumeInformationLoadError: { en: "Unable to load resume information.", hinglish: "Resume information load nahi ho saki.", hi: "रिज्यूमे की जानकारी लोड नहीं हो सकी।" },
  resumeUploadFailed: { en: "Resume upload failed.", hinglish: "Resume upload fail ho gaya.", hi: "रिज्यूमे अपलोड विफल रहा।" },
  resumeUploadedSuccessfully: { en: "Resume uploaded successfully.", hinglish: "Resume successfully upload ho gaya.", hi: "रिज्यूमे सफलतापूर्वक अपलोड हो गया।" },
  enableAiProcessing: { en: "Enable third-party AI processing in Candidate Settings before generating an AI resume draft.", hinglish: "AI resume draft banane se pehle Candidate Settings me third-party AI processing enable karein.", hi: "एआई रिज्यूमे ड्राफ्ट बनाने से पहले उम्मीदवार सेटिंग्स में तृतीय-पक्ष एआई प्रोसेसिंग सक्षम करें।" },
  aiResumeUnavailable: { en: "AI Resume Pro is temporarily unavailable.", hinglish: "AI Resume Pro abhi available nahi hai.", hi: "एआई रिज्यूमे प्रो अभी अस्थायी रूप से उपलब्ध नहीं है।" },
  aiResumeImproved: { en: "AI Resume Pro improved your draft. Review before downloading.", hinglish: "AI Resume Pro ne draft improve kiya. Download se pehle review karein.", hi: "एआई रिज्यूमे प्रो ने आपका ड्राफ्ट सुधारा है। डाउनलोड से पहले समीक्षा करें।" },
  resumeScoreError: { en: "Unable to score this resume.", hinglish: "Is resume ka score nahi mil saka.", hi: "इस रिज्यूमे का स्कोर नहीं निकाला जा सका।" },
  resumePrintError: { en: "Unable to print this resume.", hinglish: "Ye resume print nahi ho saka.", hi: "यह रिज्यूमे प्रिंट नहीं हो सका।" },
  basicDetails: { en: "Basic details", hinglish: "Basic details", hi: "मूल जानकारी" },
  careerPreferences: { en: "Career preferences", hinglish: "Career preferences", hi: "करियर प्राथमिकताएं" },
  keySkills: { en: "Key skills", hinglish: "Key skills", hi: "मुख्य कौशल" },
  skills: { en: "Skills", hinglish: "Skills", hi: "कौशल" },
  workExperience: { en: "Work experience", hinglish: "Work experience", hi: "कार्य अनुभव" },
  education: { en: "Education", hinglish: "Education", hi: "शिक्षा" },
  professionalSummary: { en: "Professional summary", hinglish: "Professional summary", hi: "पेशेवर सारांश" },
  languagesCertifications: { en: "Languages & certifications", hinglish: "Languages aur certifications", hi: "भाषाएं और प्रमाणपत्र" },
  profileDetails: { en: "Profile details", hinglish: "Profile details", hi: "प्रोफ़ाइल विवरण" },
  basicDetailsHelp: { en: "Keep your name, country, city, gender and birthday accurate for recruiter matching.", hinglish: "Recruiter matching ke liye naam, country, city, gender aur birthday sahi rakhein.", hi: "भर्तीकर्ता मिलान के लिए अपना नाम, देश, शहर, लिंग और जन्मतिथि सही रखें।" },
  careerPreferencesHelp: { en: "Tell employers what role, location, salary and availability you prefer.", hinglish: "Employers ko apni preferred role, location, salary aur availability batayein.", hi: "नियोक्ताओं को अपनी पसंदीदा भूमिका, स्थान, वेतन और उपलब्धता बताएं।" },
  keySkillsHelp: { en: "Add kitchen, production, service or operations skills recruiters search for.", hinglish: "Recruiters jo kitchen, production, service ya operations skills search karte hain woh add karein.", hi: "भर्तीकर्ताओं द्वारा खोजे जाने वाले किचन, उत्पादन, सेवा या संचालन कौशल जोड़ें।" },
  workExperienceHelp: { en: "Add your latest or current role with dates and a short responsibility summary.", hinglish: "Latest ya current role ko dates aur short responsibility summary ke saath add karein.", hi: "अपनी नवीनतम या वर्तमान भूमिका को तिथियों और जिम्मेदारियों के संक्षिप्त विवरण के साथ जोड़ें।" },
  educationHelp: { en: "Add certificate, diploma, degree or hospitality training details.", hinglish: "Certificate, diploma, degree ya hospitality training details add karein.", hi: "प्रमाणपत्र, डिप्लोमा, डिग्री या हॉस्पिटैलिटी प्रशिक्षण का विवरण जोड़ें।" },
  languagesCertificationsHelp: { en: "Add languages, English comfort and certificates.", hinglish: "Languages, English comfort aur certificates add karein.", hi: "भाषाएं, अंग्रेजी दक्षता और प्रमाणपत्र जोड़ें।" },
  profileSummaryHelp: { en: "Write a short professional summary recruiters can read quickly.", hinglish: "Recruiters ke liye ek short professional summary likhein.", hi: "भर्तीकर्ताओं के लिए एक संक्षिप्त पेशेवर सारांश लिखें।" },
  profileDetailsHelp: { en: "Update this profile section and save your changes.", hinglish: "Is profile section ko update karke changes save karein.", hi: "इस प्रोफ़ाइल अनुभाग को अपडेट करें और बदलाव सहेजें।" },
  shortlisted: { en: "Shortlisted", hinglish: "Shortlisted", hi: "चयनित सूची" },
  underReview: { en: "Under Review", hinglish: "Review me", hi: "समीक्षा में" },
  interview: { en: "Interview", hinglish: "Interview", hi: "साक्षात्कार" },
  interviews: { en: "Interviews", hinglish: "Interviews", hi: "साक्षात्कार" },
  offer: { en: "Offer", hinglish: "Offer", hi: "प्रस्ताव" },
  viewed: { en: "Viewed", hinglish: "Viewed", hi: "देखा गया" },
  rejected: { en: "Rejected", hinglish: "Reject ho gaya", hi: "अस्वीकृत" },
  searchSavedJobs: { en: "Search saved jobs...", hinglish: "Saved jobs search karo...", hi: "सहेजी नौकरियां खोजें..." },
  recentlySaved: { en: "Recently Saved", hinglish: "Recently saved", hi: "हाल में सहेजी गई" },
  salaryHighToLow: { en: "Salary High to Low", hinglish: "Salary high to low", hi: "वेतन अधिक से कम" },
  yourSavedJobs: { en: "Your saved jobs", hinglish: "Aapki saved jobs", hi: "आपकी सहेजी नौकरियां" },
  jobsSavedLater: { en: "jobs saved for later.", hinglish: "jobs baad ke liye saved hain.", hi: "नौकरियां बाद के लिए सहेजी गई हैं।" },
  jobTip: { en: "Job Tip", hinglish: "Job Tip", hi: "नौकरी सलाह" },
  exploreSimilarJobs: { en: "Explore Similar Jobs", hinglish: "Similar jobs dekho", hi: "मिलती-जुलती नौकरियां देखें" },
});
const CandidateLanguageContext = createContext(null);

const normalizeLanguage = (value) => (SUPPORTED_LANGUAGES.includes(value) ? value : "en");

export function CandidateLanguageProvider({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const language = normalizeCandidateLocale(
    getCandidateLocaleFromPathname(pathname)
  );

  useEffect(() => {
    document.documentElement.lang = candidateDocumentLanguage(language);
  }, [language]);

  const localeHref = useCallback(
    (path) => localizeExperiencePath(path, language),
    [language]
  );

  const setLanguage = useCallback((nextLanguage) => {
    const safeLanguage = normalizeLanguage(nextLanguage);
    const query = typeof window === "undefined" ? "" : window.location.search.slice(1);
    const destination = localizeExperiencePath(
      `${pathname}${query ? `?${query}` : ""}`,
      safeLanguage
    );
    document.cookie = `${CANDIDATE_LOCALE_COOKIE}=${safeLanguage}; Path=/; Max-Age=31536000; SameSite=Lax`;
    apiFetch("/candidate/settings", {
      method: "PATCH",
      body: JSON.stringify({ uiLanguage: safeLanguage }),
    }).catch(() => {});
    router.replace(destination, { scroll: false });
  }, [pathname, router]);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      localeHref,
      t: (key, variables = {}) => {
        const message = translations[key]?.[language] || translations[key]?.en || key;
        return Object.entries(variables).reduce(
          (value, [name, replacement]) => value.replaceAll(`{{${name}}}`, String(replacement)),
          message
        );
      },
    }),
    [language, localeHref, setLanguage]
  );

  return <CandidateLanguageContext.Provider value={value}>{children}</CandidateLanguageContext.Provider>;
}

export function useCandidateLanguage() {
  const context = useContext(CandidateLanguageContext);
  if (!context) {
    return {
      language: "en",
      setLanguage: () => {},
      localeHref: (path) => localizeExperiencePath(path, "en"),
      t: (key) => translations[key]?.en || key,
    };
  }
  return context;
}

export function CandidateLanguageSwitcher({ compact = false }) {
  const { language, setLanguage, t } = useCandidateLanguage();

  return (
    <label className="relative block" title={t("language")}>
      <span className="sr-only">{t("language")}</span>
      <select
        value={language}
        onChange={(event) => setLanguage(event.target.value)}
        aria-label={t("language")}
        className={`h-11 appearance-none rounded-2xl border border-orange-100 bg-white pl-10 pr-9 text-sm font-bold text-slate-700 shadow-sm outline-none transition hover:border-orange-200 focus:border-[#F97316] focus:ring-2 focus:ring-orange-100 ${
          compact ? "w-[124px]" : "w-full min-w-[140px]"
        }`}
      >
        {CANDIDATE_LANGUAGE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {compact ? option.code : option.label}
          </option>
        ))}
      </select>
      <Languages
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#F97316]"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="none"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
      >
        <path d="m6 8 4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </label>
  );
}

