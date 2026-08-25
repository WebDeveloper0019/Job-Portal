"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  HelpCircle,
  MapPin,
  Mic,
  RotateCcw,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import {
  parseCandidateVoiceField,
  parseVoiceConfirmation,
} from "@/lib/candidateVoiceParser";
import {
  bilingualEasyProfileOptionLabel as bilingualOptionLabel,
  translateEasyProfileOption as translateEasyOption,
} from "@/lib/easyProfileOptionTranslation";
import { INDIA_LOCATION_OPTIONS, INDIA_STATES } from "@/data/indiaLocations";

const ROLE_CHOICES = [
  { role: "Chef", image: "/images/simple-profile/roles/cook.png", task: "Lead the kitchen / kitchen sambhalna" },
  { role: "Cook", image: "/images/simple-profile/roles/cook.png", task: "Cook food / khana banana" },
  { role: "Waiter", image: "/images/simple-profile/roles/waiter.png", task: "Serve food / khana dena" },
  { role: "Kitchen Cleaner", image: "/images/simple-profile/roles/kitchen-cleaner.png", task: "Clean kitchen / safai" },
  { role: "Dishwasher", image: "/images/simple-profile/roles/dishwasher.png", task: "Wash plates / bartan dhona" },
  { role: "Kitchen Helper", image: "/images/simple-profile/roles/kitchen-helper.png", task: "Cut and help / chef ki madad" },
  { role: "Food Packing Staff", image: "/images/simple-profile/roles/food-packing.png", task: "Pack food / khana pack karna" },
];

const ROLE_IMAGE_GROUPS = [
  [/chef|cook|commis|sous/i, ROLE_CHOICES[0].image],
  [/waiter|steward|service/i, ROLE_CHOICES[2].image],
  [/clean|housekeep/i, ROLE_CHOICES[3].image],
  [/dish|utility|washer|scullery/i, ROLE_CHOICES[4].image],
  [/helper|assistant|prep|vegetable/i, ROLE_CHOICES[5].image],
  [/pack|dispatch|delivery/i, ROLE_CHOICES[6].image],
];

const SALARY_CHOICES = [
  [10000, 15000],
  [15000, 20000],
  [20000, 25000],
  [25000, 30000],
  [30000, 40000],
  [40000, 50000],
];

const MORE_SALARY_CHOICES = [
  [5000, 10000],
  ...SALARY_CHOICES,
  [50000, 60000],
  [60000, 80000],
  [80000, 100000],
  [100000, 150000],
];

const EXPERIENCE_CHOICES = ["Fresher", "1 Year", "2 Years", "3 Years", "5 Years", "10 Years"];
const MORE_EXPERIENCE_CHOICES = ["Fresher", "Less than 1 Year", ...Array.from({ length: 15 }, (_, index) => `${index + 1} ${index ? "Years" : "Year"}`), "15+ Years"];
const JOINING_CHOICES = ["Immediate", "7 days", "15 days", "30 days"];
const MORE_JOINING_CHOICES = ["Immediate", "3 days", "7 days", "15 days", "30 days", "45 days", "60 days", "90 days"];
const CORE_SKILLS = ["Food Preparation", "Vegetable Cutting", "Kitchen Cleaning", "Dishwashing", "Guest Service", "Packing"];
const JOB_TYPE_CHOICES = [
  { value: "full_time", en: "Full-time", hi: "पूर्णकालिक", hinglish: "Full-time" },
  { value: "part_time", en: "Part-time", hi: "अंशकालिक", hinglish: "Part-time" },
  { value: "internship", en: "Internship", hi: "इंटर्नशिप", hinglish: "Internship" },
  { value: "contract", en: "Contract", hi: "कॉन्ट्रैक्ट", hinglish: "Contract" },
];
const SHIFT_CHOICES = [
  { value: "morning", en: "Morning", hi: "सुबह", hinglish: "Morning" },
  { value: "evening", en: "Evening", hi: "शाम", hinglish: "Evening" },
  { value: "night", en: "Night", hi: "रात", hinglish: "Night" },
  { value: "rotational", en: "Rotational", hi: "बदलती शिफ्ट", hinglish: "Rotational" },
  { value: "flexible", en: "Flexible", hi: "कोई भी शिफ्ट", hinglish: "Flexible" },
];
const AVAILABILITY_CHOICES = [
  { value: "actively_looking", en: "Actively looking", hi: "तुरंत काम खोज रहे हैं", hinglish: "Actively job dekh raha/rahi hoon" },
  { value: "open_to_offers", en: "Open to offers", hi: "अच्छे प्रस्ताव के लिए तैयार", hinglish: "Achhe offer ke liye open" },
  { value: "not_looking", en: "Not looking now", hi: "अभी काम नहीं खोज रहे", hinglish: "Abhi job nahi dekh raha/rahi" },
];
const DEPARTMENT_CHOICES = ["Food Production", "Bakery & Pastry", "F&B Service", "Kitchen Stewarding", "Housekeeping", "Front Office"];
const CUISINE_CHOICES = ["North Indian", "South Indian", "Chinese", "Continental", "Tandoor", "Bakery & Pastry", "Fast Food", "Street Food"];
const QUICK_OPTION_LIMIT = 3;

const STEP_META = [
  { id: "role", voiceField: "role" },
  { id: "city", voiceField: "city" },
  { id: "salary", voiceField: "salary" },
  { id: "jobPreferences", voiceField: null },
  { id: "skills", voiceField: "skills" },
  { id: "specialties", voiceField: null },
  { id: "experience", voiceField: "experience" },
  { id: "workHistory", voiceField: "workHistory" },
  { id: "education", voiceField: "education" },
  { id: "languages", voiceField: "languages" },
  { id: "summary", voiceField: "summary" },
  { id: "joining", voiceField: "joining" },
  { id: "relocate", voiceField: "relocate" },
  { id: "liveIn", voiceField: "liveIn" },
  { id: "resume", voiceField: "resume" },
  { id: "review", voiceField: "confirmation" },
];

const REGIONAL_AUDIO_QUESTIONS = {
  "mr-IN": {
    role: "तुम्ही कोणते काम करता? चित्र निवडा किंवा तुमचे काम सांगा.",
    city: "तुम्हाला कोणत्या शहरात काम करायचे आहे?",
    salary: "तुम्हाला महिन्याला किती पगार हवा आहे?",
    skills: "तुम्हाला कोणती कामे येतात?",
    experience: "तुम्हाला किती वर्षांचा अनुभव आहे?",
    joining: "तुम्ही काम कधी सुरू करू शकता?",
    relocate: "तुम्ही दुसऱ्या शहरात काम करू शकता का?",
    liveIn: "तुम्ही कामाच्या ठिकाणी राहू शकता का?",
    resume: "तुमच्या उत्तरांवरून कामाची माहिती तयार आहे.",
    review: "तुमची माहिती ऐका आणि ती बरोबर आहे का ते सांगा.",
  },
  "bn-IN": {
    role: "আপনি কী কাজ করেন? ছবি বেছে নিন অথবা কাজটি বলুন।",
    city: "আপনি কোন শহরে কাজ করতে চান?",
    salary: "আপনি মাসে কত বেতন চান?",
    skills: "আপনি কোন কোন কাজ জানেন?",
    experience: "আপনার কত বছরের অভিজ্ঞতা আছে?",
    joining: "আপনি কবে কাজ শুরু করতে পারবেন?",
    relocate: "আপনি কি অন্য শহরে কাজ করতে পারবেন?",
    liveIn: "আপনি কি কাজের জায়গায় থাকতে পারবেন?",
    resume: "আপনার উত্তর থেকে কাজের পরিচয় তৈরি হয়েছে।",
    review: "আপনার তথ্য শুনুন এবং সঠিক হলে হ্যাঁ বলুন।",
  },
  "ta-IN": {
    role: "நீங்கள் என்ன வேலை செய்கிறீர்கள்? படத்தைத் தேர்ந்தெடுக்கவும் அல்லது வேலையைச் சொல்லவும்.",
    city: "எந்த நகரத்தில் வேலை செய்ய விரும்புகிறீர்கள்?",
    salary: "மாதம் எவ்வளவு சம்பளம் வேண்டும்?",
    skills: "உங்களுக்கு என்னென்ன வேலைகள் தெரியும்?",
    experience: "உங்களுக்கு எத்தனை ஆண்டுகள் அனுபவம் உள்ளது?",
    joining: "நீங்கள் எப்போது வேலையைத் தொடங்க முடியும்?",
    relocate: "வேறு நகரத்தில் வேலை செய்ய முடியுமா?",
    liveIn: "வேலை செய்யும் இடத்தில் தங்கி வேலை செய்ய முடியுமா?",
    resume: "உங்கள் பதில்களிலிருந்து வேலை விவரம் தயாராக உள்ளது.",
    review: "உங்கள் விவரங்களைக் கேட்டு சரியாக இருந்தால் ஆம் என்று சொல்லுங்கள்.",
  },
};

const formatMoney = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const salaryLabel = (minimum, maximum) => String(minimum) === String(maximum)
  ? formatMoney(minimum)
  : `${formatMoney(minimum)} – ${formatMoney(maximum)}`;
const roleImage = (role = "") => ROLE_IMAGE_GROUPS.find(([pattern]) => pattern.test(role))?.[1] || ROLE_CHOICES[0].image;
const unique = (values) => [...new Map(values
  .map((value) => String(value || "").normalize("NFKC").replace(/\s+/g, " ").trim())
  .filter(Boolean)
  .map((value) => [value.toLocaleLowerCase(), value])).values()];

function localized(language, english, hindi, hinglish) {
  if (language === "hi") return hindi;
  if (language === "hinglish") return hinglish;
  return english;
}

function describePatch(patch = {}, language = "en") {
  if (patch.preferredLocation) return `${localized(language, "City", "शहर", "Shehar")} ${translateEasyOption(patch.preferredLocation, language)}`;
  if (patch.expectedSalaryMin) return localized(language, `Salary ${salaryLabel(patch.expectedSalaryMin, patch.expectedSalaryMax)} per month`, `मासिक वेतन ${formatMoney(patch.expectedSalaryMin)} से ${formatMoney(patch.expectedSalaryMax)}`, `Monthly salary ${formatMoney(patch.expectedSalaryMin)} se ${formatMoney(patch.expectedSalaryMax)}`);
  if (patch.skills?.length) return `${localized(language, "Skills", "हुनर", "Skills")} ${patch.skills.map((skill) => translateEasyOption(skill, language)).join(", ")}`;
  if (patch.experience) return `${localized(language, "Experience", "अनुभव", "Experience")} ${translateEasyOption(patch.experience, language)}`;
  if (patch.experienceDescription) return `${localized(language, "Work details", "काम की जानकारी", "Work details")} ${patch.experienceDescription}`;
  if (patch.educationEntries?.length) return `${localized(language, "Education", "शिक्षा", "Education")} ${patch.educationEntries[0]?.course || patch.educationEntries[0]?.institute || ""}`;
  if (patch.languageEntries?.length) return `${localized(language, "Languages", "भाषाएँ", "Languages")} ${patch.languageEntries.map((item) => item.name).filter(Boolean).join(", ")}`;
  if (patch.bio) return `${localized(language, "Profile summary", "प्रोफाइल सारांश", "Profile summary")} ${patch.bio}`;
  if (patch.noticePeriod) return `${localized(language, "Joining", "काम शुरू", "Joining")} ${translateEasyOption(patch.noticePeriod, language)}`;
  if (patch.openToRelocate !== undefined) return localized(language, patch.openToRelocate ? "Can work in another city" : "Will stay in the current city", patch.openToRelocate ? "दूसरे शहर में काम कर सकते हैं" : "इसी शहर में काम करेंगे", patch.openToRelocate ? "Dusre shehar mein kaam kar sakte hain" : "Isi shehar mein kaam karenge");
  if (patch.openToLiveIn !== undefined) return localized(language, patch.openToLiveIn ? "Can stay at the work location" : "Will not stay at the work location", patch.openToLiveIn ? "काम की जगह पर रह सकते हैं" : "काम की जगह पर नहीं रहेंगे", patch.openToLiveIn ? "Kaam ki jagah par reh sakte hain" : "Kaam ki jagah par nahi rahenge");
  return localized(language, "Answer received", "जवाब मिल गया", "Answer mil gaya");
}

export default function AccessibleEasyProfileSetup({
  formData,
  isOpen,
  step,
  language,
  cityOptions,
  roleOptions,
  skillOptions,
  message,
  isSaving,
  onToggleOpen,
  onStepChange,
  onUpdate,
  onToggleSkill,
  onUpdateSuggestions,
  onSave,
  onUploadResume,
  onOpenProfileResume,
}) {
  const spokenLocale = language === "hi" ? "hi-IN" : "en-IN";
  const [voiceDraft, setVoiceDraft] = useState(null);
  const [voiceError, setVoiceError] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [resumeChoice, setResumeChoice] = useState("generated");
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const recognitionRef = useRef(null);
  const voiceTimerRef = useRef(null);
  const voiceFeedbackRef = useRef(null);
  const safeStep = Math.min(Math.max(Number(step) || 0, 0), STEP_META.length - 1);
  const currentMeta = STEP_META[safeStep];
  const stepSelectionKey = [
    currentMeta.id,
    formData.preferredRole,
    formData.currentRole,
    formData.preferredLocation,
    formData.city,
    formData.expectedSalaryMin,
    formData.expectedSalaryMax,
    (formData.skills || []).join(","),
    formData.experience,
    formData.noticePeriod,
    String(formData.openToRelocate),
    String(formData.openToLiveIn),
  ].join("|");
  const stepContentKey = ["role", "city", "salary", "skills", "experience", "joining", "relocate", "liveIn"]
    .includes(currentMeta.id) ? stepSelectionKey : currentMeta.id;

  const availableCityOptions = useMemo(
    () => unique([...(cityOptions || []), "Delhi", "Gurgaon", "Noida", "Mumbai", "Bengaluru", "Pune", ...INDIA_LOCATION_OPTIONS]),
    [cityOptions]
  );
  const indiaStateNames = useMemo(() => new Set(INDIA_STATES.map((state) => state.toLowerCase())), []);
  const cityChoices = availableCityOptions.slice(0, QUICK_OPTION_LIMIT);
  const availableRoleOptions = useMemo(
    () => unique((roleOptions || []).length ? roleOptions : ROLE_CHOICES.map((item) => item.role)),
    [roleOptions]
  );
  const availableSkillOptions = useMemo(() => {
    const preferred = CORE_SKILLS.filter((skill) => (skillOptions || []).some((item) => String(item).toLowerCase() === skill.toLowerCase()));
    return unique([...preferred, ...CORE_SKILLS, ...(skillOptions || [])]);
  }, [skillOptions]);
  const skillChoices = availableSkillOptions.slice(0, QUICK_OPTION_LIMIT);

  const copy = {
    badge: localized(language, "Voice-first profile", "आवाज़ से प्रोफाइल", "Voice se profile"),
    heading: localized(language, "Easy profile setup", "आसान प्रोफाइल", "Easy profile setup"),
    subheading: localized(language, "Listen, tap a picture, or speak. Nothing is saved until you confirm at the end.", "सुनें, चित्र दबाएं या बोलें। आखिर में आपकी हाँ के बाद ही जानकारी सेव होगी।", "Suno, picture tap karo ya bolo. Last mein haan bolne ke baad hi save hoga."),
    hide: localized(language, "Hide", "छुपाएं", "Chhupao"),
    open: localized(language, "Open easy mode", "आसान तरीका खोलें", "Easy mode kholo"),
    listen: localized(language, "Listen", "सुनें", "Suno"),
    speak: localized(language, "Speak answer", "जवाब बोलें", "Jawab bolo"),
    stop: localized(language, "Stop", "रोकें", "Roko"),
    tryAgain: localized(language, "Try again", "फिर कोशिश करें", "Dobara try karo"),
    choose: localized(language, "Choose a picture", "चित्र चुनें", "Picture choose karo"),
    help: localized(language, "Ask for help", "मदद लें", "Help lo"),
    back: localized(language, "Back", "पीछे", "Peechhe"),
    next: localized(language, "Next", "आगे", "Aage"),
    heard: localized(language, "We heard", "हमने सुना", "Humne suna"),
    correct: localized(language, "Yes, use this", "हाँ, यही सही है", "Haan, ye sahi hai"),
    wrong: localized(language, "No, speak again", "नहीं, फिर बोलें", "Nahi, dobara bolo"),
  };

  const englishQuestions = {
    role: localized(language, "What work do you do?", "आप क्या काम करते हैं?", "Aap kya kaam karte ho?"),
    city: localized(language, "Where do you want to work?", "आपको किस शहर में काम चाहिए?", "Kis shehar mein kaam chahiye?"),
    salary: localized(language, "How much monthly salary do you want?", "आपको महीने का कितना वेतन चाहिए?", "Mahine ki kitni salary chahiye?"),
    jobPreferences: localized(language, "What kind of job and shift do you want?", "आप किस तरह की नौकरी और शिफ्ट चाहते हैं?", "Kaunsi job type aur shift chahiye?"),
    skills: localized(language, "What work can you do? Choose all that apply.", "आपको कौन-कौन सा काम आता है?", "Aapko kaun-kaun sa kaam aata hai?"),
    specialties: localized(language, "Add your department, cuisine, and certificates", "अपना विभाग, खाने की विशेषता और सर्टिफिकेट जोड़ें", "Department, cuisine aur certificates add karo"),
    experience: localized(language, "How long have you worked?", "आपने कितने समय काम किया है?", "Kitne saal kaam kiya hai?"),
    workHistory: localized(language, "Add your latest work experience", "अपने पिछले काम की जानकारी जोड़ें", "Apne latest kaam ki details add karo"),
    education: localized(language, "Add education or training", "अपनी शिक्षा या ट्रेनिंग जोड़ें", "Education ya training add karo"),
    languages: localized(language, "Which languages can you speak?", "आप कौन-कौन सी भाषाएँ बोल सकते हैं?", "Aap kaun-kaun si languages bol sakte ho?"),
    summary: localized(language, "Tell recruiters about yourself", "भर्ती करने वालों को अपने बारे में बताएं", "Recruiter ko apne baare mein batao"),
    joining: localized(language, "When can you start work?", "आप काम कब शुरू कर सकते हैं?", "Kaam kab shuru kar sakte ho?"),
    relocate: localized(language, "Can you work in another city?", "क्या आप दूसरे शहर में काम कर सकते हैं?", "Dusre shehar mein kaam kar sakte ho?"),
    liveIn: localized(language, "Can you stay where you work?", "क्या आप काम वाली जगह पर रह सकते हैं?", "Kaam wali jagah par reh sakte ho?"),
    resume: localized(language, "Your simple work profile is ready.", "आपकी काम की जानकारी तैयार है।", "Aapki work profile ready hai."),
    review: localized(language, "Check your answers. Are they correct?", "अपनी जानकारी जांचें। क्या यह सही है?", "Details check karo. Kya sab sahi hai?"),
  };
  const question = REGIONAL_AUDIO_QUESTIONS[spokenLocale]?.[currentMeta.id] || englishQuestions[currentMeta.id];

  const speakText = useCallback((text, locale = spokenLocale) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return false;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text));
    utterance.lang = locale;
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
    return true;
  }, [spokenLocale]);
  const speakOption = useCallback((value) => {
    speakText(translateEasyOption(value, language));
  }, [language, speakText]);
  const speakSalaryRange = useCallback((minimum, maximum) => {
    speakText(localized(language, `${formatMoney(minimum)} to ${formatMoney(maximum)} per month`, `${formatMoney(minimum)} से ${formatMoney(maximum)} हर महीना`, `${formatMoney(minimum)} se ${formatMoney(maximum)} har month`));
  }, [language, speakText]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = window.setTimeout(() => speakText(question), 300);
    return () => window.clearTimeout(timer);
  }, [isOpen, question, safeStep, speakText]);

  useEffect(() => () => {
    if (voiceTimerRef.current) window.clearTimeout(voiceTimerRef.current);
    recognitionRef.current?.abort?.();
    window.speechSynthesis?.cancel?.();
  }, []);

  useEffect(() => {
    if (!voiceDraft && !voiceError) return undefined;
    const timer = window.setTimeout(() => {
      voiceFeedbackRef.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [voiceDraft, voiceError]);

  const updateAndResetReview = (patch) => {
    setReviewConfirmed(false);
    setVoiceDraft(null);
    setVoiceError("");
    onUpdate(patch);
  };

  const updatePrimaryEducation = (field, value) => {
    const entries = formData.educationEntries || [];
    const primary = entries[0] || {
      id: `easy-education-${Date.now()}`,
      level: "other",
      course: "",
      board: "",
      university: "",
      institute: "",
      city: "",
      startYear: "",
      endYear: "",
    };
    updateAndResetReview({ educationEntries: [{ ...primary, [field]: value }, ...entries.slice(1)] });
  };

  const updateLanguageEntry = (index, field, value) => {
    const entries = [...(formData.languageEntries || [])];
    entries[index] = { ...entries[index], [field]: value };
    updateAndResetReview({ languageEntries: entries });
  };

  const addLanguageEntry = () => {
    if ((formData.languageEntries || []).length >= 5) return;
    updateAndResetReview({
      languageEntries: [
        ...(formData.languageEntries || []),
        { id: `easy-language-${Date.now()}`, name: "", level: "conversational" },
      ],
    });
  };

  const removeLanguageEntry = (index) => {
    updateAndResetReview({
      languageEntries: (formData.languageEntries || []).filter((_, itemIndex) => itemIndex !== index),
    });
  };

  const toggleProfileArrayValue = (field, value, maxItems = 10) => {
    const current = formData[field] || [];
    const exists = current.some((item) => String(item).toLowerCase() === String(value).toLowerCase());
    updateAndResetReview({
      [field]: exists
        ? current.filter((item) => String(item).toLowerCase() !== String(value).toLowerCase())
        : [...current, value].slice(0, maxItems),
    });
  };

  const buildDirectVoicePatch = (transcript) => {
    if (currentMeta.id === "workHistory") return { experienceDescription: transcript };
    if (currentMeta.id === "summary") return { bio: transcript };
    if (currentMeta.id === "education") {
      const entries = formData.educationEntries || [];
      const primary = entries[0] || {
        id: `easy-education-${Date.now()}`,
        level: "other",
        course: "",
        board: "",
        university: "",
        institute: "",
        city: "",
        startYear: "",
        endYear: "",
      };
      return { educationEntries: [{ ...primary, course: transcript }, ...entries.slice(1)] };
    }
    if (currentMeta.id === "languages") {
      const names = unique(transcript.split(/,|\band\b|\baur\b|और/iu));
      if (!names.length) return null;
      return {
        languageEntries: names.slice(0, 5).map((name, index) => ({
          id: formData.languageEntries?.[index]?.id || `easy-language-${Date.now()}-${index}`,
          name,
          level: formData.languageEntries?.[index]?.level || "conversational",
        })),
      };
    }
    return null;
  };

  const applyVoiceDraft = (selectedRole = "") => {
    if (!voiceDraft) return;
    let patch = voiceDraft.patch || {};
    if (selectedRole) {
      const suggestion = voiceDraft.suggestions?.find((item) => item.role === selectedRole);
      patch = {
        preferredRole: selectedRole,
        currentRole: selectedRole,
        skills: unique([...(formData.skills || []), ...(suggestion?.skills || [])]),
      };
    }
    updateAndResetReview(patch);
    if (patch.preferredLocation) onUpdateSuggestions("city", patch.preferredLocation, { country: formData.country || "India" });
    speakText(`${describePatch(patch, language)}. ${copy.correct}`);
  };

  const stopListening = () => {
    if (voiceTimerRef.current) window.clearTimeout(voiceTimerRef.current);
    voiceTimerRef.current = null;
    recognitionRef.current?.stop?.();
    recognitionRef.current = null;
    setIsListening(false);
  };

  const confirmAndSave = async () => {
    const saved = await onSave();
    setReviewConfirmed(Boolean(saved));
    if (saved) speakText(localized(language, "Your profile is saved.", "आपकी प्रोफाइल सेव हो गई है।", "Aapki profile save ho gayi hai."));
  };

  const startVoice = (mode = "answer") => {
    if (isListening) {
      stopListening();
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError(localized(language, "Voice is unavailable here. Please choose a picture or button.", "यहाँ आवाज़ काम नहीं कर रही। चित्र या बटन चुनें।", "Voice available nahi hai. Picture ya button choose karo."));
      return;
    }

    setVoiceError("");
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = spokenLocale;
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.maxAlternatives = 3;
    setIsListening(true);

    recognition.onresult = async (event) => {
      const alternatives = Array.from(event.results?.[0] || [])
        .map((result) => result?.transcript?.trim())
        .filter(Boolean);
      let transcript = alternatives[0] || "";
      stopListening();
      if (mode === "draft-confirmation") {
        const answer = alternatives.map(parseVoiceConfirmation).find((value) => value !== null) ?? null;
        if (answer === true) applyVoiceDraft(voiceDraft?.suggestions?.[0]?.role || "");
        else if (answer === false) {
          setVoiceDraft(null);
          setVoiceError(copy.wrong);
        } else setVoiceError(localized(language, "Please say yes or no.", "कृपया हाँ या नहीं बोलें।", "Haan ya nahi bolo."));
        return;
      }
      if (mode === "final-confirmation") {
        const answer = alternatives.map(parseVoiceConfirmation).find((value) => value !== null) ?? null;
        if (answer === true) await confirmAndSave();
        else if (answer === false) onStepChange(0);
        else setVoiceError(localized(language, "Please say yes or no.", "कृपया हाँ या नहीं बोलें।", "Haan ya nahi bolo."));
        return;
      }

      const directPatch = buildDirectVoicePatch(transcript);
      if (directPatch) {
        const parsed = { originalTranscript: transcript, patch: directPatch, confidence: 1 };
        setVoiceDraft(parsed);
        speakText(`${describePatch(directPatch, language)}. ${localized(language, "Is this correct? Say yes or no.", "क्या यह सही है? हाँ या नहीं बोलें।", "Kya ye sahi hai? Haan ya nahi bolo.")}`);
        return;
      }

      const parsedAlternatives = alternatives.map((candidateTranscript) => parseCandidateVoiceField({
          field: currentMeta.voiceField,
          transcript: candidateTranscript,
          roleOptions: availableRoleOptions,
          cityOptions: availableCityOptions,
          stateOptions: INDIA_STATES,
          existingSkills: formData.skills || [],
        }));
      const parsed = parsedAlternatives.find((candidate) =>
        candidate.confidence && (Object.keys(candidate.patch || {}).length || candidate.resumeIntent)
      ) || parsedAlternatives[0] || { patch: {}, confidence: 0 };
      transcript = parsed.originalTranscript || transcript;
      if (!parsed.confidence || (!Object.keys(parsed.patch || {}).length && !parsed.resumeIntent)) {
        setVoiceDraft(null);
        setVoiceError(localized(language, `We heard “${transcript}” but could not safely use it.`, `“${transcript}” सुना, लेकिन जानकारी साफ़ नहीं थी।`, `“${transcript}” suna, lekin safely samajh nahi aaya.`));
        return;
      }
      if (parsed.resumeIntent) {
        if (parsed.resumeIntent === "upload") onUploadResume();
        else setResumeChoice("generated");
        return;
      }
      setVoiceDraft(parsed);
      const spokenResult = parsed.suggestions?.length
        ? `${localized(language, "Possible work", "मिलता-जुलता काम", "Possible work")}: ${parsed.suggestions.map((item) => bilingualOptionLabel(item.role, language)).join(localized(language, " or ", " या ", " ya "))}`
        : describePatch(parsed.patch, language);
      speakText(`${spokenResult}. ${localized(language, "Is this correct? Say yes or no.", "क्या यह सही है? हाँ या नहीं बोलें।", "Kya ye sahi hai? Haan ya nahi bolo.")}`);
    };
    recognition.onerror = (event) => {
      if (event.error === "aborted") return;
      setIsListening(false);
      setVoiceError(event.error === "not-allowed"
        ? localized(language, "Microphone permission is blocked. Choose a picture or allow microphone access.", "माइक की अनुमति बंद है। चित्र चुनें या माइक चालू करें।", "Mic permission blocked hai. Picture choose karo ya permission allow karo.")
        : localized(language, "Voice was not clear. Try again or choose a picture.", "आवाज़ साफ़ नहीं थी। फिर बोलें या चित्र चुनें।", "Voice clear nahi tha. Dobara bolo ya picture choose karo."));
    };
    recognition.onend = () => setIsListening(false);
    try {
      recognition.start();
      voiceTimerRef.current = window.setTimeout(() => {
        stopListening();
        setVoiceError(localized(language, "Listening stopped. Try again or choose a button.", "सुनना बंद हो गया। फिर कोशिश करें या बटन चुनें।", "Listening band ho gaya. Dobara try karo ya button choose karo."));
      }, 15000);
    } catch {
      setIsListening(false);
      setVoiceError(copy.choose);
    }
  };

  const selectRole = (role, skills = []) => {
    updateAndResetReview({
      preferredRole: role,
      currentRole: role,
      skills: unique([...(formData.skills || []), ...skills]),
    });
    speakText(translateEasyOption(role, language));
  };

  const selectLocation = (location) => {
    const isState = indiaStateNames.has(String(location).toLowerCase());
    updateAndResetReview({
      preferredLocation: location,
      ...(isState ? { city: "" } : { city: location }),
    });
    onUpdateSuggestions(isState ? "state" : "city", location, { country: formData.country || "India" });
    speakOption(location);
  };

  const notSelectedSpeech = localized(language, "Not selected", "नहीं चुना", "Select nahi kiya");
  const primaryEducation = formData.educationEntries?.[0];
  const workHistoryValue = formData.currentCompany || formData.experienceDescription || notSelectedSpeech;
  const educationValue = [primaryEducation?.course, primaryEducation?.institute].filter(Boolean).join(" — ") || notSelectedSpeech;
  const languagesValue = formData.languageEntries?.map((item) => item.name).filter(Boolean).join(", ") || notSelectedSpeech;
  const summaryValue = formData.bio || notSelectedSpeech;
  const jobTypeValue = (formData.jobTypes || []).map((value) => {
    const option = JOB_TYPE_CHOICES.find((item) => item.value === value);
    return option ? localized(language, option.en, option.hi, option.hinglish) : value;
  }).join(", ");
  const shiftOption = SHIFT_CHOICES.find((item) => item.value === formData.preferredShift);
  const jobPreferencesValue = [jobTypeValue, shiftOption ? localized(language, shiftOption.en, shiftOption.hi, shiftOption.hinglish) : ""].filter(Boolean).join(" • ") || notSelectedSpeech;
  const specialtiesValue = [
    ...(formData.hospitalityDepartments || []),
    ...(formData.cuisineSpecializations || []),
    ...String(formData.certificatesText || "").split(",").map((item) => item.trim()).filter(Boolean),
  ].join(", ") || notSelectedSpeech;
  const reviewItems = [
    [localized(language, "Work", "काम", "Kaam"), formData.preferredRole || formData.currentRole ? bilingualOptionLabel(formData.preferredRole || formData.currentRole, language) : notSelectedSpeech, "role"],
    [localized(language, "City", "शहर", "Shehar"), formData.preferredLocation || formData.city ? translateEasyOption(formData.preferredLocation || formData.city, language) : notSelectedSpeech, "city"],
    [localized(language, "Salary", "वेतन", "Salary"), formData.expectedSalaryMin ? salaryLabel(formData.expectedSalaryMin, formData.expectedSalaryMax) : notSelectedSpeech, "salary"],
    [localized(language, "Job preference", "नौकरी की पसंद", "Job preference"), jobPreferencesValue, "jobPreferences"],
    [localized(language, "Skills", "हुनर", "Skills"), formData.skills?.length ? formData.skills.map((item) => bilingualOptionLabel(item, language)).join(", ") : notSelectedSpeech, "skills"],
    [localized(language, "Specialties", "विशेषताएँ", "Specialties"), specialtiesValue, "specialties"],
    [localized(language, "Experience", "अनुभव", "Experience"), formData.experience ? bilingualOptionLabel(formData.experience, language) : notSelectedSpeech, "experience"],
    [localized(language, "Work history", "काम का इतिहास", "Work history"), workHistoryValue, "workHistory"],
    [localized(language, "Education", "शिक्षा", "Education"), educationValue, "education"],
    [localized(language, "Languages", "भाषाएँ", "Languages"), languagesValue, "languages"],
    [localized(language, "Summary", "सारांश", "Summary"), summaryValue, "summary"],
    [localized(language, "Joining", "काम शुरू", "Joining"), formData.noticePeriod ? bilingualOptionLabel(formData.noticePeriod, language) : notSelectedSpeech, "joining"],
  ];
  const spokenReviewItems = [
    [localized(language, "Work", "काम", "Kaam"), formData.preferredRole || formData.currentRole ? translateEasyOption(formData.preferredRole || formData.currentRole, language) : notSelectedSpeech],
    [localized(language, "City", "शहर", "Shehar"), formData.preferredLocation || formData.city ? translateEasyOption(formData.preferredLocation || formData.city, language) : notSelectedSpeech],
    [localized(language, "Salary", "वेतन", "Salary"), formData.expectedSalaryMin ? localized(language, `${salaryLabel(formData.expectedSalaryMin, formData.expectedSalaryMax)} per month`, `${formatMoney(formData.expectedSalaryMin)} से ${formatMoney(formData.expectedSalaryMax)} हर महीना`, `${formatMoney(formData.expectedSalaryMin)} se ${formatMoney(formData.expectedSalaryMax)} har month`) : notSelectedSpeech],
    [localized(language, "Job preference", "नौकरी की पसंद", "Job preference"), jobPreferencesValue],
    [localized(language, "Skills", "हुनर", "Skills"), formData.skills?.length ? formData.skills.map((skill) => translateEasyOption(skill, language)).join(", ") : notSelectedSpeech],
    [localized(language, "Specialties", "विशेषताएँ", "Specialties"), specialtiesValue],
    [localized(language, "Experience", "अनुभव", "Experience"), formData.experience ? translateEasyOption(formData.experience, language) : notSelectedSpeech],
    [localized(language, "Work history", "काम का इतिहास", "Work history"), workHistoryValue],
    [localized(language, "Education", "शिक्षा", "Education"), educationValue],
    [localized(language, "Languages", "भाषाएँ", "Languages"), languagesValue],
    [localized(language, "Summary", "सारांश", "Summary"), summaryValue],
    [localized(language, "Joining", "काम शुरू", "Joining"), formData.noticePeriod ? translateEasyOption(formData.noticePeriod, language) : notSelectedSpeech],
  ];
  const reviewSentence = spokenReviewItems.map(([label, value]) => `${label}: ${value}`).join(". ");

  const renderStep = () => {
    switch (currentMeta.id) {
      case "role":
        return <><ChoiceGrid>{availableRoleOptions.slice(0, QUICK_OPTION_LIMIT).map((role) => <RoleCard key={role} item={{ role, image: roleImage(role), task: "" }} selected={[formData.preferredRole, formData.currentRole].includes(role)} onClick={() => selectRole(role)} language={language} />)}</ChoiceGrid><MoreOptionsSelect label={localized(language, "More job roles", "और काम चुनें", "Aur job roles")} placeholder={localized(language, "Choose any job role", "कोई भी काम चुनें", "Koi bhi job role choose karo")} options={availableRoleOptions} value={formData.preferredRole || formData.currentRole} onChange={(role) => selectRole(role)} onCustomSubmit={(role) => { selectRole(role); return true; }} language={language} /></>;
      case "city":
        return <><ChoiceGrid>{cityChoices.map((location) => <ChoiceButton key={location} selected={[formData.preferredLocation, formData.city].includes(location)} onClick={() => selectLocation(location)} title={location} icon={MapPin} language={language} />)}</ChoiceGrid><LocationSearchSelect label={localized(language, "Search all Indian cities or states", "भारत के सभी शहर या राज्य खोजें", "India ke sabhi city ya state search karo")} placeholder={localized(language, "Type a city or state", "शहर या राज्य लिखें", "City ya state type karo")} options={availableCityOptions} stateNames={indiaStateNames} value={formData.preferredLocation || formData.city} onSelect={selectLocation} language={language} /></>;
      case "salary":
        return <><ChoiceGrid>{SALARY_CHOICES.slice(0, QUICK_OPTION_LIMIT).map(([minimum, maximum]) => <ChoiceButton key={minimum} selected={String(formData.expectedSalaryMin) === String(minimum)} onClick={() => { updateAndResetReview({ salaryPeriod: "monthly", expectedSalaryMin: String(minimum), expectedSalaryMax: String(maximum) }); speakSalaryRange(minimum, maximum); }} title={salaryLabel(minimum, maximum)} subtitle={localized(language, "per month", "हर महीना", "har month")} language={language} />)}</ChoiceGrid><MoreOptionsSelect label={localized(language, "More salary ranges", "और वेतन चुनें", "Aur salary ranges")} placeholder={localized(language, "Choose another monthly salary", "दूसरा मासिक वेतन चुनें", "Dusri monthly salary choose karo")} options={MORE_SALARY_CHOICES.map(([minimum, maximum]) => ({ value: `${minimum}|${maximum}`, label: salaryLabel(minimum, maximum) }))} value={formData.expectedSalaryMin && formData.expectedSalaryMax ? `${formData.expectedSalaryMin}|${formData.expectedSalaryMax}` : ""} onChange={(range) => { const [minimum, maximum] = range.split("|"); updateAndResetReview({ salaryPeriod: "monthly", expectedSalaryMin: minimum, expectedSalaryMax: maximum }); speakSalaryRange(minimum, maximum); }} customRange customLabel={localized(language, "Minimum monthly salary", "न्यूनतम मासिक वेतन", "Minimum monthly salary")} customSecondLabel={localized(language, "Maximum monthly salary", "अधिकतम मासिक वेतन", "Maximum monthly salary")} customInputMode="numeric" customInputType="number" customMin={1000} customMax={1000000} customStep={1} customValidationMessage={localized(language, "Enter a valid range from ₹1,000 to ₹10,00,000. Maximum must not be below minimum.", "₹1,000 से ₹10,00,000 तक सही सीमा लिखें। अधिकतम वेतन न्यूनतम से कम नहीं होना चाहिए।", "₹1,000 se ₹10,00,000 tak sahi range likho. Maximum, minimum se kam nahi hona chahiye.")} onCustomSubmit={(minimumSalary, maximumSalary) => { const minimum = Number(minimumSalary); const maximum = Number(maximumSalary); if (!Number.isInteger(minimum) || !Number.isInteger(maximum) || minimum < 1000 || maximum > 1000000 || maximum < minimum) return false; updateAndResetReview({ salaryPeriod: "monthly", expectedSalaryMin: String(minimum), expectedSalaryMax: String(maximum) }); speakSalaryRange(minimum, maximum); return true; }} language={language} /></>;
      case "jobPreferences":
        return <div className="space-y-3"><CompactChoiceSection label={localized(language, "Job type (choose more than one)", "नौकरी का प्रकार (एक से अधिक चुन सकते हैं)", "Job type (multiple choose kar sakte ho)")} options={JOB_TYPE_CHOICES} selectedValues={formData.jobTypes || []} language={language} onSelect={(value) => toggleProfileArrayValue("jobTypes", value, 4)} /><CompactChoiceSection label={localized(language, "Preferred shift", "पसंदीदा शिफ्ट", "Preferred shift")} options={SHIFT_CHOICES} selectedValues={formData.preferredShift ? [formData.preferredShift] : []} language={language} onSelect={(preferredShift) => updateAndResetReview({ preferredShift: formData.preferredShift === preferredShift ? "" : preferredShift })} /><CompactChoiceSection label={localized(language, "Job search status", "नौकरी खोजने की स्थिति", "Job search status")} options={AVAILABILITY_CHOICES} selectedValues={[formData.availabilityStatus || "actively_looking"]} language={language} onSelect={(availabilityStatus) => updateAndResetReview({ availabilityStatus })} /></div>;
      case "skills":
        return <><ChoiceGrid>{skillChoices.map((skill) => <ChoiceButton key={skill} selected={(formData.skills || []).some((item) => item.toLowerCase() === skill.toLowerCase())} onClick={() => { setReviewConfirmed(false); onToggleSkill(skill); speakOption(skill); }} title={skill} showCheck language={language} />)}</ChoiceGrid><MoreOptionsSelect label={localized(language, "More skills", "और हुनर चुनें", "Aur skills")} placeholder={localized(language, "Add another skill", "दूसरा हुनर जोड़ें", "Dusri skill add karo")} options={availableSkillOptions} onChange={(skill) => { if (!(formData.skills || []).some((item) => item.toLowerCase() === skill.toLowerCase())) onToggleSkill(skill); setReviewConfirmed(false); speakOption(skill); }} onCustomSubmit={(skill) => { if (!(formData.skills || []).some((item) => item.toLowerCase() === skill.toLowerCase())) onToggleSkill(skill); setReviewConfirmed(false); speakOption(skill); return true; }} language={language} /></>;
      case "specialties":
        return <div className="space-y-2.5"><CompactAddSelect label={localized(language, "Hospitality department", "हॉस्पिटैलिटी विभाग", "Hospitality department")} placeholder={localized(language, "Choose department", "विभाग चुनें", "Department choose karo")} options={DEPARTMENT_CHOICES} selectedValues={formData.hospitalityDepartments || []} onAdd={(value) => toggleProfileArrayValue("hospitalityDepartments", value, 10)} onRemove={(value) => toggleProfileArrayValue("hospitalityDepartments", value, 10)} language={language} /><CompactAddSelect label={localized(language, "Cuisine specialization", "खाने की विशेषता", "Cuisine specialization")} placeholder={localized(language, "Choose cuisine", "खाने की शैली चुनें", "Cuisine choose karo")} options={CUISINE_CHOICES} selectedValues={formData.cuisineSpecializations || []} onAdd={(value) => toggleProfileArrayValue("cuisineSpecializations", value, 15)} onRemove={(value) => toggleProfileArrayValue("cuisineSpecializations", value, 15)} language={language} /><CompactField label={localized(language, "Certificates (optional, separated by commas)", "सर्टिफिकेट (वैकल्पिक, कॉमा से अलग करें)", "Certificates (optional, comma separated)")} value={formData.certificatesText} onChange={(certificatesText) => updateAndResetReview({ certificatesText })} /></div>;
      case "experience":
        return <><ChoiceGrid>{EXPERIENCE_CHOICES.slice(0, QUICK_OPTION_LIMIT).map((experience) => <ChoiceButton key={experience} selected={formData.experience === experience} onClick={() => { updateAndResetReview({ experience }); speakOption(experience); }} title={experience} language={language} />)}</ChoiceGrid><MoreOptionsSelect label={localized(language, "More experience options", "और अनुभव चुनें", "Aur experience options")} placeholder={localized(language, "Choose your exact experience", "अपना सही अनुभव चुनें", "Exact experience choose karo")} options={MORE_EXPERIENCE_CHOICES} value={formData.experience} onChange={(experience) => { updateAndResetReview({ experience }); speakOption(experience); }} customLabel={localized(language, "Enter experience in years (0–50)", "अनुभव के वर्ष लिखें (0–50)", "Experience years likho (0–50)")} customInputMode="decimal" customInputType="number" customMin={0} customMax={50} customStep={0.5} customValidationMessage={localized(language, "Enter a valid experience from 0 to 50 years.", "0 से 50 वर्ष के बीच सही अनुभव लिखें।", "0 se 50 years ke beech sahi experience likho.")} onCustomSubmit={(experience) => { const years = Number(experience); if (!Number.isFinite(years) || years < 0 || years > 50 || years * 2 !== Math.round(years * 2)) return false; const experienceLabel = `${years} ${years === 1 ? "Year" : "Years"}`; updateAndResetReview({ experience: experienceLabel }); speakOption(experienceLabel); return true; }} language={language} /></>;
      case "workHistory":
        return <div><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold text-slate-500">{localized(language, "Add your latest job only.", "केवल अपना पिछला काम जोड़ें।", "Sirf latest job add karo.")}</p><button type="button" onClick={() => updateAndResetReview({ experience: "Fresher", currentCompany: "", experienceCity: "", experienceStartDate: "", experienceEndDate: "", experienceDescription: "", reportingTo: "" })} className="min-h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-black text-slate-700">{localized(language, "Fresher — no work history", "फ्रेशर — काम का अनुभव नहीं", "Fresher — work history nahi hai")}</button></div><div className="grid gap-2 sm:grid-cols-2"><CompactField label={localized(language, "Job title", "काम का नाम", "Job title")} value={formData.currentRole} onChange={(currentRole) => updateAndResetReview({ currentRole })} /><CompactField label={localized(language, "Company or outlet", "कंपनी या आउटलेट", "Company ya outlet")} value={formData.currentCompany} onChange={(currentCompany) => updateAndResetReview({ currentCompany })} /><CompactField label={localized(language, "Work city", "काम का शहर", "Work city")} value={formData.experienceCity} onChange={(experienceCity) => updateAndResetReview({ experienceCity })} /><CompactField label={localized(language, "Reporting manager (optional)", "रिपोर्टिंग मैनेजर (वैकल्पिक)", "Reporting manager (optional)")} value={formData.reportingTo} onChange={(reportingTo) => updateAndResetReview({ reportingTo })} /></div><CompactTextarea label={localized(language, "What work did you do?", "आपने क्या काम किया?", "Aapne kya kaam kiya?")} value={formData.experienceDescription} maxLength={1000} onChange={(experienceDescription) => updateAndResetReview({ experienceDescription })} /></div>;
      case "education":
        return <div><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold text-slate-500">{localized(language, "Add your highest education, course, or hospitality training.", "अपनी सबसे ऊँची शिक्षा, कोर्स या हॉस्पिटैलिटी ट्रेनिंग जोड़ें।", "Highest education, course ya hospitality training add karo.")}</p><button type="button" onClick={() => updateAndResetReview({ educationEntries: [] })} className={`min-h-8 rounded-lg border px-2.5 text-[11px] font-black ${!formData.educationEntries?.length ? "border-orange-400 bg-orange-50 text-orange-800" : "border-slate-200 bg-white text-slate-700"}`}>{localized(language, "No formal education", "औपचारिक शिक्षा नहीं", "Formal education nahi hai")}</button></div><div className="grid gap-2 sm:grid-cols-2"><CompactField label={localized(language, "Course or qualification", "कोर्स या योग्यता", "Course ya qualification")} value={primaryEducation?.course || ""} onChange={(value) => updatePrimaryEducation("course", value)} /><CompactField label={localized(language, "Institute", "संस्थान", "Institute")} value={primaryEducation?.institute || ""} onChange={(value) => updatePrimaryEducation("institute", value)} /><label className="block"><span className="mb-1 block text-[11px] font-black uppercase tracking-wide text-slate-500">{localized(language, "Education type", "शिक्षा का प्रकार", "Education type")}</span><select value={primaryEducation?.level || "other"} onChange={(event) => updatePrimaryEducation("level", event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-orange-500"><option value="10th">10th</option><option value="12th">12th</option><option value="diploma">{localized(language, "Diploma", "डिप्लोमा", "Diploma")}</option><option value="degree">{localized(language, "Degree", "डिग्री", "Degree")}</option><option value="certification">{localized(language, "Certificate / training", "सर्टिफिकेट / ट्रेनिंग", "Certificate / training")}</option><option value="other">{localized(language, "Other", "अन्य", "Other")}</option></select></label><CompactField label={localized(language, "Completion year", "पूरा होने का वर्ष", "Completion year")} value={primaryEducation?.endYear || ""} type="number" min="1950" max={String(new Date().getFullYear() + 10)} onChange={(value) => updatePrimaryEducation("endYear", value)} /></div></div>;
      case "languages": {
        const rows = formData.languageEntries?.length ? formData.languageEntries : [{ id: "easy-language-new", name: "", level: "conversational" }];
        return <div className="space-y-2"><p className="text-xs font-semibold text-slate-500">{localized(language, "Add up to five languages and how well you speak each one.", "अधिकतम पाँच भाषाएँ और उन्हें बोलने का स्तर जोड़ें।", "Maximum five languages aur speaking level add karo.")}</p>{rows.map((entry, index) => <div key={entry.id || index} className="grid grid-cols-[minmax(0,1fr)_minmax(120px,0.7fr)_40px] gap-2"><input value={entry.name} onChange={(event) => { if (!formData.languageEntries?.length) updateAndResetReview({ languageEntries: [{ id: `easy-language-${Date.now()}`, name: event.target.value, level: "conversational" }] }); else updateLanguageEntry(index, "name", event.target.value); }} placeholder={localized(language, "Language", "भाषा", "Language")} aria-label={localized(language, "Language", "भाषा", "Language")} className="h-10 min-w-0 rounded-xl border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-orange-500" /><select value={entry.level} onChange={(event) => updateLanguageEntry(index, "level", event.target.value)} aria-label={localized(language, "Speaking level", "बोलने का स्तर", "Speaking level")} className="h-10 min-w-0 rounded-xl border border-slate-200 bg-white px-2 text-xs font-bold outline-none focus:border-orange-500"><option value="basic">{localized(language, "Basic", "बुनियादी", "Basic")}</option><option value="conversational">{localized(language, "Conversational", "बातचीत", "Conversational")}</option><option value="professional">{localized(language, "Professional", "पेशेवर", "Professional")}</option><option value="fluent">{localized(language, "Fluent", "धाराप्रवाह", "Fluent")}</option><option value="native">{localized(language, "Native", "मातृभाषा", "Native")}</option></select><button type="button" onClick={() => removeLanguageEntry(index)} aria-label={localized(language, "Remove language", "भाषा हटाएं", "Language hatao")} className="h-10 rounded-xl border border-slate-200 text-slate-500"><X className="mx-auto" size={16} /></button></div>)}<button type="button" onClick={addLanguageEntry} disabled={(formData.languageEntries || []).length >= 5} className="h-9 rounded-xl border border-dashed border-orange-300 px-3 text-xs font-black text-orange-700 disabled:opacity-40">+ {localized(language, "Add language", "भाषा जोड़ें", "Language add karo")}</button></div>;
      }
      case "summary":
        return <div><p className="mb-2 text-xs font-semibold text-slate-500">{localized(language, "Write 2–4 short lines. Keep it truthful and job-focused.", "2–4 छोटी पंक्तियाँ लिखें। जानकारी सही और काम से जुड़ी रखें।", "2–4 short lines likho. Details true aur job-focused rakho.")}</p><CompactTextarea label={localized(language, "Profile summary", "प्रोफाइल सारांश", "Profile summary")} value={formData.bio} maxLength={1000} rows={4} onChange={(bio) => updateAndResetReview({ bio })} /></div>;
      case "joining":
        return <><ChoiceGrid>{JOINING_CHOICES.slice(0, QUICK_OPTION_LIMIT).map((noticePeriod) => <ChoiceButton key={noticePeriod} selected={formData.noticePeriod === noticePeriod} onClick={() => { updateAndResetReview({ noticePeriod }); speakOption(noticePeriod); }} title={noticePeriod} language={language} />)}</ChoiceGrid><MoreOptionsSelect label={localized(language, "More joining options", "और जॉइनिंग समय चुनें", "Aur joining options")} placeholder={localized(language, "Choose when you can join", "कब जुड़ सकते हैं चुनें", "Joining time choose karo")} options={MORE_JOINING_CHOICES} value={formData.noticePeriod} onChange={(noticePeriod) => { updateAndResetReview({ noticePeriod }); speakOption(noticePeriod); }} onCustomSubmit={(noticePeriod) => { updateAndResetReview({ noticePeriod }); speakOption(noticePeriod); return true; }} language={language} /></>;
      case "relocate":
        return <YesNoChoices value={formData.openToRelocate} onChange={(openToRelocate) => { updateAndResetReview({ openToRelocate }); speakText(localized(language, openToRelocate ? "Yes" : "No", openToRelocate ? "हाँ" : "नहीं", openToRelocate ? "Haan" : "Nahi")); }} language={language} />;
      case "liveIn":
        return <YesNoChoices value={formData.openToLiveIn} onChange={(openToLiveIn) => { updateAndResetReview({ openToLiveIn }); speakText(localized(language, openToLiveIn ? "Yes" : "No", openToLiveIn ? "हाँ" : "नहीं", openToLiveIn ? "Haan" : "Nahi")); }} language={language} />;
      case "resume":
        return (
          <div className="grid gap-2.5 sm:grid-cols-2">
            <button type="button" onClick={() => { setResumeChoice("generated"); speakText(localized(language, "We will create your work profile from these answers.", "इन जवाबों से आपकी काम की जानकारी बन जाएगी।", "In answers se aapki work profile ban jayegi.")); }} className={`min-h-28 rounded-2xl border p-4 text-left ${resumeChoice === "generated" ? "border-orange-500 bg-orange-50 ring-2 ring-orange-100" : "border-slate-200 bg-white"}`}>
              <FileText className="text-orange-600" size={26} />
              <span className="mt-2 block text-base font-black text-slate-950">{localized(language, "Create from my answers", "मेरे जवाबों से बनाएं", "Mere answers se banao")}</span>
              <span className="mt-1 block text-xs font-semibold text-slate-600">{localized(language, "No document is needed.", "कोई कागज़ जरूरी नहीं।", "Koi document zaroori nahi.")}</span>
            </button>
            <button type="button" onClick={() => { setResumeChoice("upload"); onUploadResume(); }} className={`min-h-28 rounded-2xl border p-4 text-left ${resumeChoice === "upload" ? "border-orange-500 bg-orange-50 ring-2 ring-orange-100" : "border-slate-200 bg-white"}`}>
              <Upload className="text-orange-600" size={26} />
              <span className="mt-2 block text-base font-black text-slate-950">{localized(language, "I already have a work document", "मेरे पास काम का कागज़ है", "Mere paas work document hai")}</span>
              <span className="mt-1 block text-xs font-semibold text-slate-600">{localized(language, "Choose it from this phone.", "इसे फोन से चुनें।", "Phone se choose karo.")}</span>
            </button>
            <button type="button" onClick={() => onStepChange(STEP_META.length - 1)} className="sm:col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-black text-white">
              <FileText size={19} /> {localized(language, "Continue to final check", "आखिरी जांच पर जाएं", "Final check par jao")}
            </button>
          </div>
        );
      case "review":
        return (
          <div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {reviewItems.map(([label, value, stepId], index) => (
                <button key={stepId} type="button" onClick={() => { speakText(`${spokenReviewItems[index][0]}. ${spokenReviewItems[index][1]}`); const targetStep = STEP_META.findIndex((item) => item.id === stepId); if (targetStep >= 0) onStepChange(targetStep); }} className="flex min-h-18 items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-orange-300">
                  {stepId === "role" ? <Image src={roleImage(value)} alt="" width={48} height={48} className="h-12 w-12 rounded-xl object-cover" /> : <Volume2 className="shrink-0 text-orange-600" size={20} />}
                  <span className="min-w-0"><span className="block text-xs font-black uppercase tracking-wide text-slate-400">{label}</span><span className="mt-1 line-clamp-2 block text-sm font-black text-slate-950">{value}</span></span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => speakText(`${reviewSentence}. ${localized(language, "Is this correct? Say yes or no.", "क्या यह सही है? हाँ या नहीं बोलें।", "Kya ye sahi hai? Haan ya nahi bolo.")}`)} className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 text-xs font-black text-orange-800">
              <Volume2 size={19} /> {localized(language, "Hear all my answers", "मेरी सारी जानकारी सुनें", "Meri saari details suno")}
            </button>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <button type="button" disabled={isSaving} onClick={confirmAndSave} className="min-h-12 rounded-xl bg-emerald-700 px-4 text-sm font-black text-white disabled:opacity-60">
                <Check className="mr-2 inline" size={21} /> {isSaving ? "Saving…" : localized(language, "Yes, save my profile", "हाँ, मेरी प्रोफाइल सेव करें", "Haan, profile save karo")}
              </button>
              <button type="button" onClick={() => { setReviewConfirmed(false); onStepChange(0); }} className="min-h-12 rounded-xl border border-slate-300 bg-white px-4 text-sm font-black text-slate-800">
                <X className="mr-2 inline" size={21} /> {localized(language, "No, change an answer", "नहीं, जवाब बदलें", "Nahi, answer change karo")}
              </button>
            </div>
            {reviewConfirmed && message ? (
              <div className="mt-3 rounded-2xl bg-emerald-50 p-3">
                <p className="text-sm font-bold text-emerald-800">{message}</p>
                <button type="button" onClick={onOpenProfileResume} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-black text-white">
                  <FileText size={18} /> {localized(language, "Open my simple résumé", "मेरी काम की जानकारी खोलें", "Mera simple resume kholo")}
                </button>
              </div>
            ) : null}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <section className="rounded-3xl border border-orange-100 bg-gradient-to-br from-white via-white to-orange-50 p-3 shadow-sm md:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex rounded-full bg-orange-100 px-2.5 py-1 text-[10px] font-black text-orange-700">{copy.badge}</span>
            <h2 className="text-base font-black text-slate-950">{copy.heading}</h2>
          </div>
          {!isOpen ? <p className="mt-1 max-w-2xl text-xs font-semibold leading-5 text-slate-600">{copy.subheading}</p> : null}
        </div>
        <button type="button" onClick={onToggleOpen} className="min-h-10 rounded-xl border border-orange-200 bg-white px-4 text-xs font-black text-orange-700">{isOpen ? copy.hide : copy.open}</button>
      </div>

      {isOpen ? (
        <div className="mt-3 rounded-2xl border border-orange-100 bg-white p-3 md:p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-600">{safeStep + 1} / {STEP_META.length}</p>
              <h3 className="mt-1 text-lg font-black leading-7 text-slate-950">{question}</h3>
            </div>
            <div className="h-3 w-36 overflow-hidden rounded-full bg-orange-100" aria-label={`Step ${safeStep + 1} of ${STEP_META.length}`}>
              <div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${((safeStep + 1) / STEP_META.length) * 100}%` }} />
            </div>
          </div>

          <div className="my-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <button type="button" onClick={() => speakText(question)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 text-xs font-black text-orange-800"><Volume2 size={17} /> {copy.listen}</button>
            {currentMeta.voiceField ? <button type="button" onClick={() => startVoice(currentMeta.id === "review" ? "final-confirmation" : "answer")} className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 text-xs font-black text-white ${isListening ? "bg-red-600 ring-2 ring-red-100" : "bg-orange-600"}`}><Mic size={17} /> {isListening ? copy.stop : copy.speak}</button> : null}
          </div>

          {voiceDraft ? (
            <div ref={voiceFeedbackRef} className="mb-3 rounded-xl border-2 border-emerald-300 bg-emerald-50 p-2.5" role="status">
              <p className="text-xs font-black uppercase tracking-wide text-emerald-800">{copy.heard}: “{voiceDraft.originalTranscript}”</p>
              {voiceDraft.suggestions?.length ? (
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {voiceDraft.suggestions.map((suggestion) => <RoleCard key={suggestion.role} item={{ role: suggestion.role, image: roleImage(suggestion.role), task: suggestion.matchedTasks?.[0] || "This work may match" }} onClick={() => applyVoiceDraft(suggestion.role)} compact language={language} />)}
                </div>
              ) : <p className="mt-2 text-base font-black text-emerald-950">{describePatch(voiceDraft.patch, language)}</p>}
              {!voiceDraft.suggestions?.length ? <div className="mt-2 grid gap-2 sm:grid-cols-2"><button type="button" onClick={() => applyVoiceDraft()} className="min-h-10 rounded-xl bg-emerald-700 px-3 text-xs font-black text-white">{copy.correct}</button><button type="button" onClick={() => { setVoiceDraft(null); startVoice("answer"); }} className="min-h-10 rounded-xl border border-emerald-400 bg-white px-3 text-xs font-black text-emerald-900">{copy.wrong}</button></div> : null}
              <button type="button" onClick={() => startVoice("draft-confirmation")} className="mt-1.5 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-black text-emerald-900"><Mic size={15} /> {localized(language, "Say yes or no", "हाँ या नहीं बोलें", "Haan ya nahi bolo")}</button>
            </div>
          ) : null}

          {voiceError ? (
            <div ref={voiceFeedbackRef} className="mb-3 rounded-xl border border-amber-300 bg-amber-50 p-2.5" role="alert">
              <p className="text-sm font-bold text-amber-950">{voiceError}</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <button type="button" onClick={() => startVoice("answer")} className="min-h-10 rounded-xl bg-amber-700 px-3 text-xs font-black text-white"><RotateCcw className="mr-1.5 inline" size={16} />{copy.tryAgain}</button>
                <button type="button" onClick={() => { setVoiceError(""); speakText(copy.choose); }} className="min-h-10 rounded-xl border border-amber-400 bg-white px-3 text-xs font-black text-amber-950">{copy.choose}</button>
                <Link href="/help-center" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-amber-400 bg-white px-3 text-xs font-black text-amber-950"><HelpCircle className="mr-1.5" size={16} />{copy.help}</Link>
              </div>
            </div>
          ) : null}

          {!voiceDraft && !voiceError ? <div key={stepContentKey}>{renderStep()}</div> : null}

          {currentMeta.id !== "review" ? (
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <button type="button" onClick={() => onStepChange(Math.max(0, safeStep - 1))} disabled={safeStep === 0} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-black text-slate-700 disabled:opacity-30"><ChevronLeft size={16} />{copy.back}</button>
              <button type="button" onClick={() => onStepChange(Math.min(STEP_META.length - 1, safeStep + 1))} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-orange-600 px-4 text-xs font-black text-white">{copy.next}<ChevronRight size={16} /></button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function ChoiceGrid({ children }) {
  return <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">{children}</div>;
}

function LocationSearchSelect({ label, placeholder, options, stateNames, value, onSelect, language }) {
  const [query, setQuery] = useState(value || "");
  const [isOpen, setIsOpen] = useState(false);
  const normalizedQuery = query.trim().toLocaleLowerCase("en-IN");
  const matches = useMemo(() => {
    if (!normalizedQuery) return options.filter((option) => stateNames.has(option.toLowerCase())).slice(0, 8);
    const startsWith = [];
    const includes = [];
    for (const option of options) {
      const normalizedOption = option.toLocaleLowerCase("en-IN");
      if (normalizedOption.startsWith(normalizedQuery)) startsWith.push(option);
      else if (normalizedOption.includes(normalizedQuery)) includes.push(option);
      if (startsWith.length >= 8) break;
    }
    return [...startsWith, ...includes].slice(0, 8);
  }, [normalizedQuery, options, stateNames]);

  const choose = (location) => {
    setQuery(location);
    setIsOpen(false);
    onSelect(location);
  };

  return (
    <div className="relative mt-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
      <label className="block text-[11px] font-black uppercase tracking-wide text-slate-500" htmlFor="easy-profile-location-search">{label}</label>
      <div className="relative mt-1.5">
        <MapPin aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-orange-600" size={17} />
        <input
          id="easy-profile-location-search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls="easy-profile-location-results"
          autoComplete="off"
          value={query}
          onChange={(event) => { setQuery(event.target.value); setIsOpen(true); }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => window.setTimeout(() => setIsOpen(false), 120)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && matches[0]) {
              event.preventDefault();
              choose(matches[0]);
            }
            if (event.key === "Escape") setIsOpen(false);
          }}
          placeholder={placeholder}
          className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm font-bold normal-case tracking-normal text-slate-800 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
        />
      </div>
      {isOpen ? (
        <div id="easy-profile-location-results" role="listbox" className="absolute left-2.5 right-2.5 z-20 mt-1 max-h-52 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
          {matches.length ? matches.map((location) => (
            <button key={location} type="button" role="option" aria-selected={location === value} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(location)} className="flex min-h-9 w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm font-bold text-slate-800 hover:bg-orange-50">
              <span>{bilingualOptionLabel(location, language)}</span>
              <span className="ml-3 shrink-0 text-[10px] font-black uppercase text-slate-400">{stateNames.has(location.toLowerCase()) ? localized(language, "State", "राज्य", "State") : localized(language, "City", "शहर", "City")}</span>
            </button>
          )) : <p className="px-2.5 py-2 text-xs font-bold text-slate-500">{localized(language, "No Indian city or state found", "कोई भारतीय शहर या राज्य नहीं मिला", "Koi Indian city ya state nahi mila")}</p>}
        </div>
      ) : null}
    </div>
  );
}

function MoreOptionsSelect({
  label,
  placeholder,
  options = [],
  value = "",
  onChange,
  onCustomSubmit,
  customLabel = "Type an option not listed",
  customInputMode = "text",
  customInputType = "text",
  customRange = false,
  customSecondLabel = "Maximum value",
  customMin,
  customMax,
  customStep,
  customValidationMessage,
  language,
}) {
  const [isCustomOpen, setIsCustomOpen] = useState(false);
  const [customValue, setCustomValue] = useState("");
  const [customSecondValue, setCustomSecondValue] = useState("");
  const [customError, setCustomError] = useState("");

  const normalizedOptions = unique(options.map((option) => typeof option === "string" ? option : option?.value)).map((optionValue) => {
    const original = options.find((option) => (typeof option === "string" ? option : option?.value) === optionValue);
    return { value: optionValue, label: typeof original === "string" ? original : original?.label || optionValue };
  });
  const selectedValue = normalizedOptions.some((option) => String(option.value) === String(value)) ? value : "";

  const submitCustomValue = (event) => {
    event.preventDefault();
    const answer = customValue.trim();
    if (!answer) {
      setCustomError(customValidationMessage || localized(language, "Enter a valid value.", "सही जानकारी लिखें।", "Sahi value likho."));
      return;
    }
    const secondAnswer = customSecondValue.trim();
    if (customRange && !secondAnswer) {
      setCustomError(customValidationMessage || localized(language, "Enter a valid value.", "सही जानकारी लिखें।", "Sahi value likho."));
      return;
    }
    const accepted = onCustomSubmit?.(answer, secondAnswer);
    if (accepted !== false) {
      setCustomValue("");
      setCustomSecondValue("");
      setCustomError("");
      setIsCustomOpen(false);
    } else {
      setCustomError(customValidationMessage || localized(language, "Enter a valid value.", "सही जानकारी लिखें।", "Sahi value likho."));
    }
  };

  return (
    <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
      <label className="block text-[11px] font-black uppercase tracking-wide text-slate-500">
        {label}
        <select
          value={selectedValue}
          onChange={(event) => {
            if (event.target.value === "__custom__") {
              setIsCustomOpen(true);
              return;
            }
            setIsCustomOpen(false);
            setCustomValue("");
            setCustomSecondValue("");
            setCustomError("");
            if (event.target.value) onChange?.(event.target.value);
          }}
          className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-bold normal-case tracking-normal text-slate-800 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
        >
          <option value="">{placeholder}</option>
          {normalizedOptions.map((option) => <option key={option.value} value={option.value}>{bilingualOptionLabel(option.label, language)}</option>)}
          {onCustomSubmit ? <option value="__custom__">{localized(language, "Other — type my own", "अन्य — खुद लिखें", "Other — khud likho")}</option> : null}
        </select>
      </label>
      {isCustomOpen ? (
        <form onSubmit={submitCustomValue} className="mt-2">
          <div className="flex gap-2">
          <input
            value={customValue}
            onChange={(event) => { setCustomValue(event.target.value); setCustomError(""); }}
            type={customInputType}
            inputMode={customInputMode}
            min={customMin}
            max={customMax}
            step={customStep}
            placeholder={customLabel}
            aria-label={customLabel}
            aria-invalid={Boolean(customError)}
            className={`h-10 min-w-0 flex-1 rounded-lg border bg-white px-3 text-sm font-semibold text-slate-900 outline-none focus:ring-2 ${customError ? "border-red-500 focus:border-red-500 focus:ring-red-100" : "border-slate-300 focus:border-orange-500 focus:ring-orange-100"}`}
          />
          {customRange ? <input
            value={customSecondValue}
            onChange={(event) => { setCustomSecondValue(event.target.value); setCustomError(""); }}
            type={customInputType}
            inputMode={customInputMode}
            min={customMin}
            max={customMax}
            step={customStep}
            placeholder={customSecondLabel}
            aria-label={customSecondLabel}
            aria-invalid={Boolean(customError)}
            className={`h-10 min-w-0 flex-1 rounded-lg border bg-white px-3 text-sm font-semibold text-slate-900 outline-none focus:ring-2 ${customError ? "border-red-500 focus:border-red-500 focus:ring-red-100" : "border-slate-300 focus:border-orange-500 focus:ring-orange-100"}`}
          /> : null}
          <button type="submit" className="h-10 rounded-lg bg-slate-900 px-4 text-xs font-black text-white">
            {localized(language, "Add", "जोड़ें", "Add")}
          </button>
          </div>
          {customError ? <p className="mt-1.5 text-xs font-bold text-red-600" role="alert">{customError}</p> : null}
        </form>
      ) : null}
    </div>
  );
}

function CompactChoiceSection({ label, options, selectedValues, onSelect, language }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[11px] font-black uppercase tracking-wide text-slate-500">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const selected = selectedValues.includes(option.value);
          return <button key={option.value} type="button" aria-pressed={selected} onClick={() => onSelect(option.value)} className={`min-h-9 rounded-xl border px-3 text-xs font-black ${selected ? "border-orange-500 bg-orange-50 text-orange-800 ring-1 ring-orange-100" : "border-slate-200 bg-white text-slate-700"}`}>{localized(language, option.en, option.hi, option.hinglish)}</button>;
        })}
      </div>
    </fieldset>
  );
}

function CompactAddSelect({ label, placeholder, options, selectedValues, onAdd, onRemove, language }) {
  const availableOptions = options.filter((option) => !selectedValues.includes(option));
  return (
    <div>
      <label className="block">
        <span className="mb-1 block text-[11px] font-black uppercase tracking-wide text-slate-500">{label}</span>
        <select value="" onChange={(event) => { if (event.target.value) onAdd(event.target.value); }} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-orange-500">
          <option value="">{placeholder}</option>
          {availableOptions.map((option) => <option key={option} value={option}>{bilingualOptionLabel(option, language)}</option>)}
        </select>
      </label>
      {selectedValues.length ? <div className="mt-1.5 flex flex-wrap gap-1.5">{selectedValues.map((value) => <button key={value} type="button" onClick={() => onRemove(value)} className="inline-flex min-h-7 items-center gap-1 rounded-full bg-orange-50 px-2.5 text-[11px] font-black text-orange-800">{bilingualOptionLabel(value, language)} <X size={12} /></button>)}</div> : null}
    </div>
  );
}

function CompactField({ label, value = "", onChange, type = "text", min, max }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[11px] font-black uppercase tracking-wide text-slate-500">{label}</span>
      <input
        type={type}
        min={min}
        max={max}
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
      />
    </label>
  );
}

function CompactTextarea({ label, value = "", onChange, maxLength, rows = 3 }) {
  return (
    <label className="mt-2 block">
      <span className="mb-1 block text-[11px] font-black uppercase tracking-wide text-slate-500">{label}</span>
      <textarea
        rows={rows}
        maxLength={maxLength}
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold leading-5 text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
      />
      {maxLength ? <span className="mt-1 block text-right text-[10px] font-bold text-slate-400">{String(value || "").length}/{maxLength}</span> : null}
    </label>
  );
}

function ChoiceButton({ title, subtitle, icon: Icon, selected, onClick, showCheck, language = "en" }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} className={`relative min-h-14 rounded-xl border p-2.5 text-left transition active:scale-[0.98] ${selected ? "border-orange-500 bg-orange-50 ring-2 ring-orange-100" : "border-slate-200 bg-white hover:border-orange-300"}`}>
      {Icon ? <Icon className="mb-2 text-orange-600" size={24} /> : null}
      {showCheck && selected ? <span className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-orange-600 text-white"><Check size={17} /></span> : null}
      <span className="block text-sm font-black text-slate-950">{bilingualOptionLabel(title, language)}</span>
      {subtitle ? <span className="mt-1 block text-xs font-semibold text-slate-500">{subtitle}</span> : null}
    </button>
  );
}

function RoleCard({ item, selected, onClick, compact = false, language = "en" }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} className={`flex overflow-hidden rounded-xl border text-left transition active:scale-[0.98] ${compact ? "min-h-20" : "min-h-16"} ${selected ? "border-orange-500 bg-orange-50 ring-2 ring-orange-100" : "border-slate-200 bg-white hover:border-orange-300"}`}>
      <Image src={item.image} alt="" width={80} height={80} className={`${compact ? "h-20 w-20" : "h-16 w-16"} shrink-0 bg-orange-50/40 object-contain`} />
      <span className="flex min-w-0 flex-1 flex-col justify-center p-2">
        <span className="block text-xs font-black leading-4 text-slate-950">{bilingualOptionLabel(item.role, language)}</span>
        {compact ? <span className="mt-0.5 line-clamp-2 block text-[10px] font-semibold leading-4 text-slate-600">{item.task}</span> : null}
      </span>
    </button>
  );
}

function YesNoChoices({ value, onChange, language }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <ChoiceButton selected={value === true} onClick={() => onChange(true)} title={localized(language, "Yes", "हाँ", "Haan")} subtitle={localized(language, "I can", "मैं कर सकता/सकती हूँ", "Main kar sakta/sakti hoon")} />
      <ChoiceButton selected={value === false} onClick={() => onChange(false)} title={localized(language, "No", "नहीं", "Nahi")} subtitle={localized(language, "I cannot", "मैं नहीं कर सकता/सकती", "Main nahi kar sakta/sakti")} />
    </div>
  );
}
