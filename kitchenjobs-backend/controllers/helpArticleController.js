import HelpArticle from "../models/HelpArticle.js";
import HelpArticleFeedback from "../models/HelpArticleFeedback.js";
import crypto from "node:crypto";
import ApiError from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getVerifiedRequestIp } from "../middlewares/verifiedProxyIp.js";
import { generateCloudflareSupportReply } from "../utils/supportAiProvider.js";

const safeRegex = (value) => String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const publicFields = "title slug summary content category audience keywords faqs coverImage seo relatedArticles publishedAt lastReviewedAt updatedAt";

const searchStopWords = new Set([
  "a", "an", "and", "are", "can", "do", "for", "how", "i", "in", "is", "it", "my", "of", "on", "or", "the", "to", "what", "why",
  "का", "की", "के", "को", "क्या", "कैसे", "में", "मेरा", "मेरी", "और", "पर", "है",
]);

const normalizedSearchTerms = (search) => [...new Set(
  String(search || "")
    .toLocaleLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .map((term) => term.trim())
    .filter((term) => term.length > 1 && !searchStopWords.has(term))
)].slice(0, 8);

const articleSearchScore = (article, search, terms) => {
  const title = String(article.title || "").toLocaleLowerCase();
  const summary = String(article.summary || "").toLocaleLowerCase();
  const content = String(article.content || "").toLocaleLowerCase();
  const keywords = (article.keywords || []).join(" ").toLocaleLowerCase();
  const phrase = search.toLocaleLowerCase();
  let score = 0;
  if (title.includes(phrase)) score += 20;
  if (keywords.includes(phrase)) score += 14;
  if (summary.includes(phrase)) score += 10;
  for (const term of terms) {
    if (title.includes(term)) score += 6;
    if (keywords.includes(term)) score += 5;
    if (summary.includes(term)) score += 3;
    if (content.includes(term)) score += 1;
  }
  return score;
};

export const getPublishedHelpArticles = asyncHandler(async (req, res) => {
  const query = { status: "published" };
  const audience = String(req.query.audience || "").trim();
  const category = String(req.query.category || "").trim();
  const search = String(req.query.q || "").trim().slice(0, 100);
  if (["candidate", "recruiter"].includes(audience)) query.audience = { $in: [audience, "both"] };
  if (category) query.category = category;
  if (search) {
    const terms = normalizedSearchTerms(search);
    const patterns = [search, ...terms].map((term) => new RegExp(safeRegex(term), "i"));
    query.$or = patterns.flatMap((pattern) => [
      { title: pattern }, { summary: pattern }, { content: pattern }, { keywords: pattern },
    ]);
  }
  let articles = await HelpArticle.find(query).select(publicFields).sort({ publishedAt: -1, title: 1 }).limit(100).lean();
  if (search) {
    const terms = normalizedSearchTerms(search);
    articles = articles
      .map((article) => ({ article, score: articleSearchScore(article, search, terms) }))
      .sort((left, right) => right.score - left.score || String(left.article.title).localeCompare(String(right.article.title)))
      .slice(0, 20)
      .map(({ article }) => article);
  }
  res.json({ success: true, data: { articles } });
});

export const getPublishedHelpArticle = asyncHandler(async (req, res) => {
  const article = await HelpArticle.findOne({ slug: req.params.slug, status: "published" })
    .select(publicFields)
    .populate("relatedArticles", "title slug summary category audience")
    .lean();
  if (!article) throw new ApiError(404, "This help article could not be found.", { code: "HELP_ARTICLE_NOT_FOUND" });
  res.json({ success: true, data: { article } });
});

export const submitHelpArticleFeedback = asyncHandler(async (req, res) => {
  if (typeof req.body?.helpful !== "boolean") throw new ApiError(400, "Choose yes or no.", { code: "HELP_FEEDBACK_INVALID" });
  const article = await HelpArticle.findOne({ slug: req.params.slug, status: "published" }).select("_id");
  if (!article) throw new ApiError(404, "This help article could not be found.", { code: "HELP_ARTICLE_NOT_FOUND" });
  const secret = process.env.SESSION_SECRET || process.env.PROXY_SHARED_SECRET || "kitchenjobs-help-feedback";
  const fingerprint = crypto.createHmac("sha256", secret).update(`${getVerifiedRequestIp(req)}\n${req.get("user-agent") || ""}`).digest("hex");
  const result = await HelpArticleFeedback.updateOne(
    { article: article._id, fingerprint },
    { $setOnInsert: { article: article._id, fingerprint, helpful: req.body.helpful } },
    { upsert: true }
  );
  if (result.upsertedCount) {
    await HelpArticle.updateOne({ _id: article._id }, { $inc: { [req.body.helpful ? "helpfulYes" : "helpfulNo"]: 1 } });
  }
  res.json({ success: true, message: result.upsertedCount ? "Thank you for your feedback." : "Your feedback was already recorded." });
});

export const assistantAction = (action, role, jobSearch = null) => {
  const paths = {
    jobs: "/jobs",
    applications: role === "recruiter" ? "/recruiter/dashboard" : "/candidate/applications",
    profile: role === "recruiter" ? "/recruiter/settings" : "/candidate/profile",
    resume: "/candidate/resume",
    billing: role === "recruiter" ? "/recruiter/billing" : "/candidate/plans",
    post_job: "/recruiter/jobs/new",
    verification: "/recruiter/onboarding",
    support: "/support/new",
  };
  const labels = {
    jobs: "Search jobs", applications: "Open applications", profile: "Open profile", resume: "Open resume",
    billing: "Open plans and billing", post_job: "Create a job post", verification: "Open verification", support: "Contact support",
  };
  if (action === "jobs" && jobSearch?.keyword && jobSearch?.location) {
    const params = new URLSearchParams({ keyword: jobSearch.keyword, location: jobSearch.location });
    return { type: action, href: `/jobs?${params.toString()}`, label: labels[action] };
  }
  return paths[action] ? { type: action, href: paths[action], label: labels[action] } : null;
};

export const socialAssistantReply = ({ message, language, role }) => {
  const normalized = message.toLocaleLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const greeting = /^(hi|hello|hey|hi buddy|hello buddy|hey buddy|namaste|नमस्ते|हाय|हेलो)$/iu.test(normalized);
  const gratitude = /^(thanks|thank you|thankyou|thanks buddy|धन्यवाद|शुक्रिया)$/iu.test(normalized);
  const friendly = /^(nice to meet you|good to meet you|you too|same to you|आपसे मिलकर अच्छा लगा)$/iu.test(normalized);
  if (!greeting && !gratitude && !friendly) return null;
  const suggestions = role === "recruiter"
    ? (language === "hi" ? ["मेरी जॉब मंजूर क्यों नहीं हुई?", "मेरा प्लान समझाएँ"] : ["Why is my job not approved?", "Explain my plan"])
    : (language === "hi" ? ["मेरे लिए जॉब खोजें", "मेरा आवेदन कैसे देखें?"] : ["Help me find a job", "How do I track my application?"]);
  if (gratitude) return { answer: language === "hi" ? "आपका स्वागत है! अगर KitchenJobs पर किसी और चीज़ में मदद चाहिए तो बताइए।" : "You’re welcome! Tell me if you need help with anything else on KitchenJobs.", suggestions };
  if (friendly) return { answer: language === "hi" ? "आपसे मिलकर मुझे भी अच्छा लगा! मैं KitchenJobs से जुड़ी किस चीज़ में आपकी मदद करूँ?" : "Nice to meet you too! What would you like help with on KitchenJobs?", suggestions };
  return { answer: language === "hi" ? "नमस्ते! मैं आपकी KitchenJobs से जुड़ी समस्या समझकर मदद कर सकता हूँ। आज आपको किस चीज़ में मदद चाहिए?" : "Hello! I can understand your KitchenJobs question and help you step by step. What do you need help with today?", suggestions };
};

const intentCategories = {
  job_search: ["jobs", "getting_started"],
  apply: ["applications"],
  application_status: ["applications"],
  payment: ["billing"],
  profile: ["account", "getting_started"],
  resume: ["account", "getting_started"],
  job_post: ["recruiting"],
  job_approval: ["recruiting"],
  verification: ["recruiting", "account"],
  safety: ["safety"],
};

const normalizeAssistantText = (value) => String(value || "")
  .toLocaleLowerCase()
  .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
  .replace(/\s+/g, " ")
  .trim();

const cleanJobSearchPart = (value) => String(value || "")
  .replace(/\b(?:please|kindly|help me|can you|could you|show me|find me|i want|i need|looking for|search for|find|search)\b/gi, " ")
  .replace(/\b(?:a|an|the|some|any)\b/gi, " ")
  .replace(/\b(?:jobs?|vacanc(?:y|ies)|work|openings?|internships?)\b/gi, " ")
  .replace(/\b(?:in|at|around|near me|nearby)\b/gi, " ")
  .replace(/[?,.!]+/g, " ")
  .replace(/\s+/g, " ")
  .trim()
  .slice(0, 80);

export const extractAssistantJobSearch = ({ message, history = [] }) => {
  const source = String(message || "").replace(/\s+/g, " ").trim().slice(0, 180);
  const nearby = /\b(?:near me|nearby)\b/i.test(source) || /मेरे पास|आस\s*पास/u.test(source);
  const locationMatch = source.match(/\b(?:in|at|around)\s+([\p{L}\p{M}][\p{L}\p{M}\s-]{1,60})$/iu);
  const hindiLocationMatch = source.match(/([\p{L}\p{M}][\p{L}\p{M}\s-]{1,60})\s+में\s+(?:नौकरी|जॉब|काम)/u);
  const location = cleanJobSearchPart(locationMatch?.[1] || hindiLocationMatch?.[1] || "");
  const roleSource = source
    .replace(/\b(?:in|at|around)\s+[\p{L}\p{M}][\p{L}\p{M}\s-]{1,60}$/iu, " ")
    .replace(/\b(?:near me|nearby)\b/gi, " ");
  let keyword = cleanJobSearchPart(roleSource);
  const hasOpportunityWord = /\b(?:jobs?|vacanc(?:y|ies)|work|openings?|internships?)\b/i.test(source)
    || /नौकरी|जॉब|काम|इंटर्नशिप/u.test(source);
  if (!hasOpportunityWord) keyword = "";

  const previousUser = [...history].reverse().find((item) => item?.role === "user")?.text;
  const previous = previousUser
    ? extractAssistantJobSearch({ message: previousUser, history: [] })
    : { keyword: "", location: "", nearby: false };
  const shortReply = source.split(/\s+/).length <= 4 && !hasOpportunityWord;
  if (shortReply && previous.keyword && (!previous.location || previous.nearby)) {
    return { keyword: previous.keyword, location: cleanJobSearchPart(source), nearby: false };
  }
  if (shortReply && !previous.keyword && !previous.location && source.includes(",")) {
    const [role, city] = source.split(",", 2).map(cleanJobSearchPart);
    return { keyword: role, location: city, nearby: false };
  }
  return {
    keyword: keyword || previous.keyword || "",
    location: location || previous.location || "",
    nearby,
  };
};

export const detectAssistantIntent = ({ message, history = [], role = "visitor" }) => {
  const current = normalizeAssistantText(message);
  const previousUserMessage = [...history].reverse().find((item) => item?.role === "user")?.text || "";
  const contextual = current.split(" ").length <= 5
    ? `${normalizeAssistantText(previousUserMessage)} ${current}`.trim()
    : current;
  const has = (pattern) => pattern.test(contextual);

  if (has(/\b(fake|fraud|scam|otp|cheat|suspicious|money for job|pay for job)\b|फर्जी|धोखा|ओटीपी|स्कैम/u)) return "safety";
  if (has(/\b(payment|paid|pay|refund|charged|deducted|transaction|plan|subscription|coupon|billing)\b|भुगतान|पैसे कट|रिफंड|प्लान|पेमेंट/u)) return "payment";
  if (has(/\b(resume|cv|curriculum vitae)\b|रिज्यूमे|बायोडाटा/u)) return "resume";
  if (has(/\b(profile|account|personal details|phone number|email address)\b|प्रोफाइल|अकाउंट/u)) return "profile";
  if (has(/\b(verification|verify|kyc|documents? rejected)\b|वेरिफिकेशन|सत्यापन|केवाईसी/u)) return "verification";
  if (has(/\b(application status|track(?:ing)? (?:my )?application|applied jobs?|where is my application|selected|shortlisted|rejected)\b|आवेदन.*(?:स्थिति|स्टेटस)|अप्लाई.*(?:स्थिति|स्टेटस)/u)) return "application_status";
  if (has(/\b(apply|applying|application|submit application)\b|आवेदन|अप्लाई/u)) return "apply";
  if (role === "recruiter" && has(/\b(approval|approved|pending approval|job rejected|moderation)\b|मंजूर|अप्रूव/u)) return "job_approval";
  if (role === "recruiter" && has(/\b(post|publish|create|add|list)\b.{0,20}\b(job|vacancy|internship)\b|\b(job|vacancy|internship)\b.{0,20}\b(post|publish|create|add|list)\b/u)) return "job_post";
  if (has(/\b(find|search|looking for|need|want|show|help.*find)\b.{0,30}\b(job|jobs|work|vacancy|internship)\b|\b(job|jobs|work|vacancy|internship)\b.{0,30}\b(find|search|near me)\b|नौकरी|काम.*(?:खोज|चाहिए)|जॉब.*(?:खोज|चाहिए)/u)) return "job_search";
  if (has(/\b(support|human|agent|ticket|complaint|contact team)\b|सहायता|शिकायत|टिकट/u)) return "support";
  return "unknown";
};

const firstArticleFor = (articles, categories) => articles.find((article) => categories.includes(article.category));

export const guidedAssistantReply = ({ intent, language, role, articles = [], jobSearch = null }) => {
  const hi = language === "hi";
  const relevant = firstArticleFor(articles, intentCategories[intent] || []);
  const withCitation = (reply) => ({ ...reply, citedSlugs: relevant ? [relevant.slug] : [] });
  const replies = {
    job_search: (() => {
      const keyword = jobSearch?.keyword || "";
      const location = jobSearch?.location || "";
      if (keyword && location) return {
        answer: hi
          ? `समझ गया—आप ${location} में ${keyword} की नौकरी चाहते हैं। नीचे “जॉब खोजें” दबाएँ; खोज में पद और शहर पहले से भरे होंगे। नौकरी खोलकर वेतन, शिफ्ट और कंपनी जाँचें, फिर सही लगे तो आवेदन करें।`
          : `Understood—you want ${keyword} jobs in ${location}. Select Search jobs below; the role and city are already included. Open a listing to check the employer, salary and shift, then apply if it suits you.`,
        action: "jobs", suggestedReplies: [],
      };
      if (keyword && jobSearch?.nearby) return {
        answer: hi
          ? `मैं ${keyword} की नज़दीकी नौकरियाँ खोज सकता हूँ, लेकिन मुझे आपका शहर या इलाका अपने-आप नहीं मिलता। अपना शहर लिखें—जैसे “दिल्ली”—ताकि मैं सही खोज तैयार कर सकूँ।`
          : `I can search for ${keyword} jobs near you, but I cannot detect your city automatically. Tell me your city or area—for example, “Delhi”—and I’ll prepare the correct search.`,
        action: null, suggestedReplies: hi ? ["दिल्ली", "मुंबई", "बेंगलुरु"] : ["Delhi", "Mumbai", "Bengaluru"],
      };
      if (keyword) return {
        answer: hi ? `आप ${keyword} की नौकरी खोज रहे हैं। किस शहर या इलाके में?` : `You’re looking for ${keyword} jobs. Which city or area should I search?`,
        action: null, suggestedReplies: hi ? ["दिल्ली", "मुंबई", "बेंगलुरु"] : ["Delhi", "Mumbai", "Bengaluru"],
      };
      if (location) return {
        answer: hi ? `आप ${location} में नौकरी चाहते हैं। कौन-सा पद—जैसे शेफ, कुक या किचन हेल्पर?` : `You want a job in ${location}. Which role should I search for—for example, Chef, Cook or Kitchen Helper?`,
        action: null, suggestedReplies: hi ? ["शेफ", "कुक", "किचन हेल्पर"] : ["Chef", "Cook", "Kitchen Helper"],
      };
      return {
        answer: hi ? "ज़रूर। एक ही संदेश में पद और शहर लिखें—जैसे “दिल्ली में शेफ की नौकरी”—ताकि मैं आपके लिए सही खोज खोल सकूँ।" : "Sure. Tell me the role and city in one message—for example, “Chef jobs in Delhi”—so I can prepare the right search for you.",
        action: null, suggestedReplies: hi ? ["दिल्ली में शेफ की नौकरी", "मुंबई में कुक की नौकरी"] : ["Chef jobs in Delhi", "Cook jobs in Mumbai"],
      };
    })(),
    apply: {
      answer: hi ? "जॉब खोलें, उसकी जानकारी ध्यान से पढ़ें और ‘अप्लाई’ दबाएँ। आवेदन भेजने से पहले अपनी प्रोफाइल पूरी रखें।" : "Open the job, read its details carefully and select Apply. Complete your profile before submitting so the recruiter receives the required information.",
      action: "jobs", suggestedReplies: hi ? ["मेरा आवेदन कहाँ दिखेगा?"] : ["Where can I see my application?"],
    },
    application_status: {
      answer: hi ? "अपने सभी भेजे गए आवेदनों और उनकी मौजूदा स्थिति देखने के लिए ‘मेरे आवेदन’ खोलें। स्थिति रिक्रूटर के अपडेट करने पर बदलेगी।" : "Open My Applications to see every application you submitted and its current status. The status changes when the recruiter updates it.",
      action: "applications", suggestedReplies: hi ? ["स्थिति नहीं बदली तो क्या करूँ?"] : ["What if the status has not changed?"],
    },
    payment: {
      answer: hi ? "अगर पैसे कट गए हैं तो दोबारा भुगतान न करें। पहले प्लान और बिलिंग में स्थिति देखें; प्लान सक्रिय न हो तो ट्रांज़ैक्शन आईडी के साथ सहायता अनुरोध भेजें।" : "If money was deducted, do not pay again. First check Plans and Billing; if the plan is still inactive, send support the transaction ID without sharing card, bank, OTP or PIN details.",
      action: "billing", suggestedReplies: hi ? ["पैसे कटे लेकिन प्लान चालू नहीं हुआ"] : ["Payment deducted but plan is inactive"],
    },
    profile: {
      answer: hi ? "अपनी जानकारी बदलने या पूरी करने के लिए प्रोफाइल खोलें। सही नाम, फ़ोन, शहर, अनुभव और कौशल भरें, फिर बदलाव सेव करें।" : "Open your Profile to add or update your details. Enter the correct name, phone, city, experience and skills, then save the changes.",
      action: "profile", suggestedReplies: hi ? ["प्रोफाइल पूरी क्यों नहीं दिख रही?"] : ["Why is my profile incomplete?"],
    },
    resume: {
      answer: hi ? "अपना रिज्यूमे देखने या सुधारने के लिए रिज्यूमे पेज खोलें। अनुभव, कौशल और संपर्क जानकारी जाँचने के बाद उसे सेव करें।" : "Open Resume to review or improve it. Check your experience, skills and contact information, then save the updated resume.",
      action: "resume", suggestedReplies: hi ? ["अच्छा रिज्यूमे कैसे बनाऊँ?"] : ["How can I improve my resume?"],
    },
    job_post: {
      answer: hi ? "नई भर्ती जोड़ने के लिए ‘जॉब पोस्ट करें’ खोलें, सभी जरूरी जानकारी भरें और समीक्षा के लिए भेजें।" : "Open Create a Job Post, complete the required vacancy details and submit it for review.",
      action: "post_job", suggestedReplies: hi ? ["जॉब मंजूर होने में समय क्यों लगता है?"] : ["Why is my job awaiting approval?"],
    },
    job_approval: {
      answer: hi ? "जॉब की मंजूरी उसकी जानकारी और रिक्रूटर सत्यापन की समीक्षा पर निर्भर करती है। अपने रिक्रूटर डैशबोर्ड में स्थिति और मांगे गए बदलाव देखें।" : "Job approval depends on review of the vacancy details and recruiter verification. Check its status and any requested changes in your recruiter dashboard.",
      action: "verification", suggestedReplies: hi ? ["मेरे दस्तावेज़ कैसे सत्यापित होंगे?"] : ["How do I complete verification?"],
    },
    verification: {
      answer: hi ? "वेरिफिकेशन पेज खोलें और मांगे गए सही दस्तावेज़ जमा करें। OTP, PIN या बैंक पासवर्ड कभी साझा न करें।" : "Open Verification and submit the requested valid documents. Never share an OTP, PIN or banking password.",
      action: "verification", suggestedReplies: hi ? ["दस्तावेज़ रिजेक्ट क्यों हुआ?"] : ["Why was my document rejected?"],
    },
    safety: {
      answer: hi ? "नौकरी के लिए पैसे, OTP, PIN या बैंक पासवर्ड मांगना खतरे का संकेत है। भुगतान न करें, बातचीत के सबूत रखें और सहायता टीम को रिपोर्ट भेजें।" : "A request for money, an OTP, PIN or banking password for a job is a warning sign. Do not pay, keep evidence of the conversation and report it to support.",
      action: "support", suggestedReplies: hi ? ["संदिग्ध ऑफर रिपोर्ट करें"] : ["Report a suspicious offer"],
    },
    support: {
      answer: hi ? "आप सहायता टीम को निजी अनुरोध भेज सकते हैं और जवाब अपने सपोर्ट इनबॉक्स में देख सकते हैं। समस्या, अपेक्षित परिणाम और दिख रहा त्रुटि संदेश लिखें।" : "You can send a private request to the support team and follow replies in your support inbox. Include what happened, what you expected and any error message shown.",
      action: "support", suggestedReplies: [],
    },
  };
  if (replies[intent]) return withCitation(replies[intent]);
  return {
    answer: hi
      ? "मैं आपकी बात को सही विषय से नहीं जोड़ पाया। क्या आपकी समस्या जॉब खोजने, आवेदन, प्रोफाइल, भुगतान या रिक्रूटर अकाउंट से जुड़ी है?"
      : "I could not identify the right help topic yet. Is your question about finding a job, an application, your profile, a payment or a recruiter account?",
    action: "support",
    suggestedReplies: role === "recruiter"
      ? (hi ? ["जॉब पोस्ट करना", "भुगतान की समस्या", "वेरिफिकेशन"] : ["Post a job", "Payment problem", "Verification"])
      : (hi ? ["जॉब खोजना", "आवेदन देखना", "भुगतान की समस्या"] : ["Find a job", "Track an application", "Payment problem"]),
    citedSlugs: [],
  };
};

export const answerSupportAssistant = asyncHandler(async (req, res) => {
  const message = String(req.body?.message || "").replace(/\s+/g, " ").trim().slice(0, 500);
  if (message.length < 2) throw new ApiError(400, "Please enter a clear question.", { code: "ASSISTANT_QUESTION_REQUIRED" });
  const role = ["candidate", "recruiter"].includes(req.body?.role) ? req.body.role : "visitor";
  const language = req.body?.language === "hi" || /\p{Script=Devanagari}/u.test(message) ? "hi" : "en";
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6).map((item) => ({
    role: item?.role === "assistant" ? "assistant" : "user",
    text: String(item?.text || "").replace(/\s+/g, " ").trim().slice(0, 500),
  })).filter((item) => item.text) : [];
  const socialReply = socialAssistantReply({ message, language, role });
  if (socialReply) {
    return res.json({ success: true, data: { answer: socialReply.answer, action: null, suggestedReplies: socialReply.suggestions, citations: [] } });
  }
  const intent = detectAssistantIntent({ message, history, role });
  const jobSearch = intent === "job_search" ? extractAssistantJobSearch({ message, history }) : null;
  const searchText = [...history.filter((item) => item.role === "user").map((item) => item.text), message].join(" ").slice(-1500);
  const terms = normalizedSearchTerms(searchText);
  const query = { status: "published" };
  if (role !== "visitor") query.audience = { $in: [role, "both"] };
  if (intentCategories[intent]) query.category = { $in: intentCategories[intent] };
  let articles = await HelpArticle.find(query).select("title slug summary content category audience keywords").sort({ publishedAt: -1 }).limit(50).lean();
  const scoredArticles = articles
    .map((article) => ({ article, score: articleSearchScore(article, searchText, terms) }))
    .sort((left, right) => right.score - left.score);
  const matchedArticles = scoredArticles.filter(({ score }) => score > 0);
  articles = (matchedArticles.length > 0
    ? matchedArticles
    : (intentCategories[intent] ? scoredArticles.slice(0, 3) : []))
    .slice(0, 5)
    .map(({ article }) => article);
  const guidedResult = guidedAssistantReply({ intent, language, role, articles, jobSearch });
  const result = await generateCloudflareSupportReply({
    message,
    history,
    language,
    role,
    page: String(req.body?.page || "").slice(0, 300),
    intent,
    articles,
    guidedReply: guidedResult,
    jobSearch,
  }) || guidedResult;
  const allowedSlugs = new Set(articles.map((article) => article.slug));
  const citations = (result.citedSlugs || []).filter((slug) => allowedSlugs.has(slug)).slice(0, 3)
    .map((slug) => { const article = articles.find((item) => item.slug === slug); return { slug, title: article.title }; });
  res.json({ success: true, data: {
    answer: String(result.answer || "").trim().slice(0, 1800),
    action: assistantAction(result.action, role, jobSearch),
    suggestedReplies: (result.suggestedReplies || []).map((value) => String(value).trim().slice(0, 100)).filter(Boolean).slice(0, 3),
    citations,
  } });
});
