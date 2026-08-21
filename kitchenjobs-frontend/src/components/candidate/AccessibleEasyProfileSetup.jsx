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

const SPOKEN_LANGUAGES = [
  { label: "English", nativeLabel: "English", locale: "en-IN", appLanguage: "en" },
  { label: "Hinglish", nativeLabel: "Hindi + English", locale: "en-IN", appLanguage: "hinglish" },
  { label: "Hindi", nativeLabel: "हिन्दी", locale: "hi-IN", appLanguage: "hi" },
  { label: "Marathi", nativeLabel: "मराठी", locale: "mr-IN" },
  { label: "Bengali", nativeLabel: "বাংলা", locale: "bn-IN" },
  { label: "Tamil", nativeLabel: "தமிழ்", locale: "ta-IN" },
];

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

const EXPERIENCE_CHOICES = ["Fresher", "1 Year", "2 Years", "3 Years", "5 Years", "10 Years"];
const JOINING_CHOICES = ["Immediate", "7 days", "15 days", "30 days"];
const CORE_SKILLS = ["Food Preparation", "Vegetable Cutting", "Kitchen Cleaning", "Dishwashing", "Guest Service", "Packing"];

const STEP_META = [
  { id: "language", voiceField: "" },
  { id: "role", voiceField: "role" },
  { id: "city", voiceField: "city" },
  { id: "salary", voiceField: "salary" },
  { id: "skills", voiceField: "skills" },
  { id: "experience", voiceField: "experience" },
  { id: "joining", voiceField: "joining" },
  { id: "relocate", voiceField: "relocate" },
  { id: "liveIn", voiceField: "liveIn" },
  { id: "resume", voiceField: "resume" },
  { id: "review", voiceField: "confirmation" },
];

const REGIONAL_AUDIO_QUESTIONS = {
  "mr-IN": {
    language: "तुम्हाला कोणत्या भाषेत ऐकायचे आणि बोलायचे आहे?",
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
    language: "আপনি কোন ভাষায় শুনতে ও বলতে চান?",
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
    language: "எந்த மொழியில் கேட்கவும் பேசவும் விரும்புகிறீர்கள்?",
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
const salaryLabel = (minimum, maximum) => `${formatMoney(minimum)} – ${formatMoney(maximum)}`;
const roleImage = (role = "") => ROLE_IMAGE_GROUPS.find(([pattern]) => pattern.test(role))?.[1] || ROLE_CHOICES[0].image;
const unique = (values) => [...new Set(values.filter(Boolean))];

function localized(language, english, hindi, hinglish) {
  if (language === "hi") return hindi;
  if (language === "hinglish") return hinglish;
  return english;
}

function describePatch(patch = {}) {
  if (patch.preferredLocation) return `City ${patch.preferredLocation}`;
  if (patch.expectedSalaryMin) return `Salary ${salaryLabel(patch.expectedSalaryMin, patch.expectedSalaryMax)}`;
  if (patch.skills?.length) return `Skills ${patch.skills.join(", ")}`;
  if (patch.experience) return `Experience ${patch.experience}`;
  if (patch.noticePeriod) return `Joining ${patch.noticePeriod}`;
  if (patch.openToRelocate !== undefined) return patch.openToRelocate ? "Can work in another city" : "Will stay in the current city";
  if (patch.openToLiveIn !== undefined) return patch.openToLiveIn ? "Can stay at the work location" : "Does not need to stay at work";
  return "Answer received";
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
  onLanguageChange,
  onUpdate,
  onToggleSkill,
  onUpdateSuggestions,
  onSave,
  onUploadResume,
  onOpenProfileResume,
}) {
  const [spokenLocale, setSpokenLocale] = useState(language === "hi" ? "hi-IN" : "en-IN");
  const [voiceDraft, setVoiceDraft] = useState(null);
  const [voiceError, setVoiceError] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [resumeChoice, setResumeChoice] = useState("generated");
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const recognitionRef = useRef(null);
  const voiceTimerRef = useRef(null);
  const safeStep = Math.min(Math.max(Number(step) || 0, 0), STEP_META.length - 1);
  const currentMeta = STEP_META[safeStep];

  const availableCityOptions = useMemo(
    () => unique([...(cityOptions || []), "Delhi", "Gurgaon", "Noida", "Mumbai", "Bengaluru", "Pune"]),
    [cityOptions]
  );
  const cityChoices = availableCityOptions.slice(0, 6);
  const availableRoleOptions = useMemo(
    () => unique([...(roleOptions || []), ...ROLE_CHOICES.map((item) => item.role)]),
    [roleOptions]
  );
  const skillChoices = useMemo(() => {
    const preferred = CORE_SKILLS.filter((skill) => (skillOptions || []).some((item) => String(item).toLowerCase() === skill.toLowerCase()));
    return unique([...preferred, ...CORE_SKILLS, ...(skillOptions || [])]).slice(0, 6);
  }, [skillOptions]);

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
    language: localized(language, "Which language do you speak?", "आप कौन सी भाषा बोलते हैं?", "Aap kaunsi language bolte ho?"),
    role: localized(language, "What work do you do?", "आप क्या काम करते हैं?", "Aap kya kaam karte ho?"),
    city: localized(language, "Where do you want to work?", "आपको किस शहर में काम चाहिए?", "Kis shehar mein kaam chahiye?"),
    salary: localized(language, "How much monthly salary do you want?", "आपको महीने का कितना वेतन चाहिए?", "Mahine ki kitni salary chahiye?"),
    skills: localized(language, "What work can you do? Choose all that apply.", "आपको कौन-कौन सा काम आता है?", "Aapko kaun-kaun sa kaam aata hai?"),
    experience: localized(language, "How long have you worked?", "आपने कितने समय काम किया है?", "Kitne saal kaam kiya hai?"),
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

  const updateAndResetReview = (patch) => {
    setReviewConfirmed(false);
    setVoiceDraft(null);
    setVoiceError("");
    onUpdate(patch);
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
    if (patch.preferredRole) onUpdateSuggestions("job_role", patch.preferredRole);
    if (patch.preferredLocation) onUpdateSuggestions("city", patch.preferredLocation, { country: formData.country || "India" });
    speakText(`${describePatch(patch)}. ${copy.correct}`);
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
      const transcript = event.results?.[0]?.[0]?.transcript?.trim() || "";
      stopListening();
      if (mode === "draft-confirmation") {
        const answer = parseVoiceConfirmation(transcript);
        if (answer === true) applyVoiceDraft(voiceDraft?.suggestions?.[0]?.role || "");
        else if (answer === false) {
          setVoiceDraft(null);
          setVoiceError(copy.wrong);
        } else setVoiceError(localized(language, "Please say yes or no.", "कृपया हाँ या नहीं बोलें।", "Haan ya nahi bolo."));
        return;
      }
      if (mode === "final-confirmation") {
        const answer = parseVoiceConfirmation(transcript);
        if (answer === true) await confirmAndSave();
        else if (answer === false) onStepChange(1);
        else setVoiceError(localized(language, "Please say yes or no.", "कृपया हाँ या नहीं बोलें।", "Haan ya nahi bolo."));
        return;
      }

      const parsed = parseCandidateVoiceField({
        field: currentMeta.voiceField,
        transcript,
        roleOptions: availableRoleOptions,
        cityOptions: availableCityOptions,
        existingSkills: formData.skills || [],
      });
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
        ? `Possible work: ${parsed.suggestions.map((item) => item.role).join(" or ")}`
        : describePatch(parsed.patch);
      speakText(`${spokenResult}. Is this correct? Say yes or no.`);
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

  const chooseLanguage = (option) => {
    setSpokenLocale(option.locale);
    if (option.appLanguage) onLanguageChange(option.appLanguage);
    speakText(option.nativeLabel, option.locale);
  };

  const selectRole = (role, skills = []) => {
    updateAndResetReview({
      preferredRole: role,
      currentRole: role,
      skills: unique([...(formData.skills || []), ...skills]),
    });
    onUpdateSuggestions("job_role", role);
    speakText(role);
  };

  const reviewItems = [
    ["Work", formData.preferredRole || formData.currentRole || "Not selected"],
    ["City", formData.preferredLocation || formData.city || "Not selected"],
    ["Salary", formData.expectedSalaryMin ? salaryLabel(formData.expectedSalaryMin, formData.expectedSalaryMax) : "Not selected"],
    ["Skills", formData.skills?.length ? formData.skills.join(", ") : "Not selected"],
    ["Experience", formData.experience || "Not selected"],
    ["Joining", formData.noticePeriod || "Not selected"],
  ];
  const reviewSentence = reviewItems.map(([label, value]) => `${label}: ${value}`).join(". ");

  const renderStep = () => {
    switch (currentMeta.id) {
      case "language":
        return <ChoiceGrid>{SPOKEN_LANGUAGES.map((option) => <ChoiceButton key={`${option.label}-${option.locale}`} selected={spokenLocale === option.locale && (option.appLanguage ? language === option.appLanguage : true)} onClick={() => chooseLanguage(option)} title={option.nativeLabel} subtitle={option.label !== option.nativeLabel ? option.label : "Tap to hear"} />)}</ChoiceGrid>;
      case "role":
        return <ChoiceGrid>{ROLE_CHOICES.map((item) => <RoleCard key={item.role} item={item} selected={[formData.preferredRole, formData.currentRole].includes(item.role)} onClick={() => selectRole(item.role)} />)}</ChoiceGrid>;
      case "city":
        return <ChoiceGrid>{cityChoices.map((city) => <ChoiceButton key={city} selected={[formData.preferredLocation, formData.city].includes(city)} onClick={() => { updateAndResetReview({ preferredLocation: city, city: formData.city || city }); onUpdateSuggestions("city", city, { country: formData.country || "India" }); speakText(city); }} title={city} icon={MapPin} />)}</ChoiceGrid>;
      case "salary":
        return <ChoiceGrid>{SALARY_CHOICES.map(([minimum, maximum]) => <ChoiceButton key={minimum} selected={String(formData.expectedSalaryMin) === String(minimum)} onClick={() => { updateAndResetReview({ salaryPeriod: "monthly", expectedSalaryMin: String(minimum), expectedSalaryMax: String(maximum) }); speakText(`${formatMoney(minimum)} to ${formatMoney(maximum)} per month`); }} title={salaryLabel(minimum, maximum)} subtitle={localized(language, "per month", "हर महीना", "har month")} />)}</ChoiceGrid>;
      case "skills":
        return <ChoiceGrid>{skillChoices.map((skill) => <ChoiceButton key={skill} selected={(formData.skills || []).some((item) => item.toLowerCase() === skill.toLowerCase())} onClick={() => { setReviewConfirmed(false); onToggleSkill(skill); speakText(skill); }} title={skill} showCheck />)}</ChoiceGrid>;
      case "experience":
        return <ChoiceGrid>{EXPERIENCE_CHOICES.map((experience) => <ChoiceButton key={experience} selected={formData.experience === experience} onClick={() => { updateAndResetReview({ experience }); speakText(experience); }} title={experience} />)}</ChoiceGrid>;
      case "joining":
        return <ChoiceGrid>{JOINING_CHOICES.map((noticePeriod) => <ChoiceButton key={noticePeriod} selected={formData.noticePeriod === noticePeriod} onClick={() => { updateAndResetReview({ noticePeriod }); speakText(noticePeriod); }} title={noticePeriod} />)}</ChoiceGrid>;
      case "relocate":
        return <YesNoChoices value={formData.openToRelocate} onChange={(openToRelocate) => { updateAndResetReview({ openToRelocate }); speakText(openToRelocate ? "Yes" : "No"); }} language={language} />;
      case "liveIn":
        return <YesNoChoices value={formData.openToLiveIn} onChange={(openToLiveIn) => { updateAndResetReview({ openToLiveIn }); speakText(openToLiveIn ? "Yes" : "No"); }} language={language} />;
      case "resume":
        return (
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => { setResumeChoice("generated"); speakText(localized(language, "We will create your work profile from these answers.", "इन जवाबों से आपकी काम की जानकारी बन जाएगी।", "In answers se aapki work profile ban jayegi.")); }} className={`min-h-40 rounded-3xl border p-5 text-left ${resumeChoice === "generated" ? "border-orange-500 bg-orange-50 ring-4 ring-orange-100" : "border-slate-200 bg-white"}`}>
              <FileText className="text-orange-600" size={34} />
              <span className="mt-4 block text-lg font-black text-slate-950">{localized(language, "Create from my answers", "मेरे जवाबों से बनाएं", "Mere answers se banao")}</span>
              <span className="mt-2 block text-sm font-semibold text-slate-600">{localized(language, "No document is needed.", "कोई कागज़ जरूरी नहीं।", "Koi document zaroori nahi.")}</span>
            </button>
            <button type="button" onClick={() => { setResumeChoice("upload"); onUploadResume(); }} className={`min-h-40 rounded-3xl border p-5 text-left ${resumeChoice === "upload" ? "border-orange-500 bg-orange-50 ring-4 ring-orange-100" : "border-slate-200 bg-white"}`}>
              <Upload className="text-orange-600" size={34} />
              <span className="mt-4 block text-lg font-black text-slate-950">{localized(language, "I already have a work document", "मेरे पास काम का कागज़ है", "Mere paas work document hai")}</span>
              <span className="mt-2 block text-sm font-semibold text-slate-600">{localized(language, "Choose it from this phone.", "इसे फोन से चुनें।", "Phone se choose karo.")}</span>
            </button>
            <button type="button" onClick={() => onStepChange(STEP_META.length - 1)} className="sm:col-span-2 inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-black text-white">
              <FileText size={19} /> {localized(language, "Continue to final check", "आखिरी जांच पर जाएं", "Final check par jao")}
            </button>
          </div>
        );
      case "review":
        return (
          <div>
            <div className="grid gap-3 sm:grid-cols-2">
              {reviewItems.map(([label, value], index) => (
                <button key={label} type="button" onClick={() => { speakText(`${label}. ${value}`); if (index < 6) onStepChange(index + 1); }} className="flex min-h-24 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-orange-300">
                  {label === "Work" ? <Image src={roleImage(value)} alt="" width={64} height={64} className="h-16 w-16 rounded-2xl object-cover" /> : <Volume2 className="shrink-0 text-orange-600" size={24} />}
                  <span><span className="block text-xs font-black uppercase tracking-wide text-slate-400">{label}</span><span className="mt-1 block text-sm font-black text-slate-950">{value}</span></span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => speakText(`${reviewSentence}. Is this correct? Say yes or no.`)} className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-4 text-sm font-black text-orange-800">
              <Volume2 size={19} /> {localized(language, "Hear all my answers", "मेरी सारी जानकारी सुनें", "Meri saari details suno")}
            </button>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button type="button" disabled={isSaving} onClick={confirmAndSave} className="min-h-16 rounded-2xl bg-emerald-700 px-5 text-base font-black text-white disabled:opacity-60">
                <Check className="mr-2 inline" size={21} /> {isSaving ? "Saving…" : localized(language, "Yes, save my profile", "हाँ, मेरी प्रोफाइल सेव करें", "Haan, profile save karo")}
              </button>
              <button type="button" onClick={() => { setReviewConfirmed(false); onStepChange(1); }} className="min-h-16 rounded-2xl border border-slate-300 bg-white px-5 text-base font-black text-slate-800">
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
    <section className="rounded-[28px] border border-orange-100 bg-gradient-to-br from-white via-white to-orange-50 p-4 shadow-sm md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-black text-orange-700">{copy.badge}</span>
          <h2 className="mt-3 text-xl font-black text-slate-950">{copy.heading}</h2>
          <p className="mt-1 max-w-2xl text-sm font-semibold leading-6 text-slate-600">{copy.subheading}</p>
        </div>
        <button type="button" onClick={onToggleOpen} className="min-h-12 rounded-2xl border border-orange-200 bg-white px-5 text-sm font-black text-orange-700">{isOpen ? copy.hide : copy.open}</button>
      </div>

      {isOpen ? (
        <div className="mt-5 rounded-3xl border border-orange-100 bg-white p-4 md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-600">{safeStep + 1} / {STEP_META.length}</p>
              <h3 className="mt-2 text-xl font-black leading-8 text-slate-950">{question}</h3>
            </div>
            <div className="h-3 w-36 overflow-hidden rounded-full bg-orange-100" aria-label={`Step ${safeStep + 1} of ${STEP_META.length}`}>
              <div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${((safeStep + 1) / STEP_META.length) * 100}%` }} />
            </div>
          </div>

          <div className="my-4 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            <button type="button" onClick={() => speakText(question)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-4 text-sm font-black text-orange-800"><Volume2 size={19} /> {copy.listen}</button>
            {currentMeta.voiceField ? <button type="button" onClick={() => startVoice(currentMeta.id === "review" ? "final-confirmation" : "answer")} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-black text-white ${isListening ? "bg-red-600 ring-4 ring-red-100" : "bg-orange-600"}`}><Mic size={19} /> {isListening ? copy.stop : copy.speak}</button> : null}
          </div>

          {renderStep()}

          {voiceDraft ? (
            <div className="mt-5 rounded-3xl border-2 border-emerald-300 bg-emerald-50 p-4" role="status">
              <p className="text-xs font-black uppercase tracking-wide text-emerald-800">{copy.heard}: “{voiceDraft.originalTranscript}”</p>
              {voiceDraft.suggestions?.length ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {voiceDraft.suggestions.map((suggestion) => <RoleCard key={suggestion.role} item={{ role: suggestion.role, image: roleImage(suggestion.role), task: suggestion.matchedTasks?.[0] || "This work may match" }} onClick={() => applyVoiceDraft(suggestion.role)} compact />)}
                </div>
              ) : <p className="mt-2 text-base font-black text-emerald-950">{describePatch(voiceDraft.patch)}</p>}
              {!voiceDraft.suggestions?.length ? <div className="mt-4 grid gap-2 sm:grid-cols-2"><button type="button" onClick={() => applyVoiceDraft()} className="min-h-12 rounded-2xl bg-emerald-700 px-4 text-sm font-black text-white">{copy.correct}</button><button type="button" onClick={() => { setVoiceDraft(null); startVoice("answer"); }} className="min-h-12 rounded-2xl border border-emerald-400 bg-white px-4 text-sm font-black text-emerald-900">{copy.wrong}</button></div> : null}
              <button type="button" onClick={() => startVoice("draft-confirmation")} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-black text-emerald-900"><Mic size={17} /> {localized(language, "Say yes or no", "हाँ या नहीं बोलें", "Haan ya nahi bolo")}</button>
            </div>
          ) : null}

          {voiceError ? (
            <div className="mt-5 rounded-3xl border border-amber-300 bg-amber-50 p-4" role="alert">
              <p className="font-bold text-amber-950">{voiceError}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <button type="button" onClick={() => startVoice("answer")} className="min-h-12 rounded-2xl bg-amber-700 px-4 text-sm font-black text-white"><RotateCcw className="mr-2 inline" size={18} />{copy.tryAgain}</button>
                <button type="button" onClick={() => { setVoiceError(""); speakText(copy.choose); }} className="min-h-12 rounded-2xl border border-amber-400 bg-white px-4 text-sm font-black text-amber-950">{copy.choose}</button>
                <Link href="/help-center" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-amber-400 bg-white px-4 text-sm font-black text-amber-950"><HelpCircle className="mr-2" size={18} />{copy.help}</Link>
              </div>
            </div>
          ) : null}

          {currentMeta.id !== "review" ? (
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <button type="button" onClick={() => onStepChange(Math.max(0, safeStep - 1))} disabled={safeStep === 0} className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-700 disabled:opacity-30"><ChevronLeft size={18} />{copy.back}</button>
              <button type="button" onClick={() => onStepChange(Math.min(STEP_META.length - 1, safeStep + 1))} className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-orange-600 px-5 text-sm font-black text-white">{copy.next}<ChevronRight size={18} /></button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function ChoiceGrid({ children }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{children}</div>;
}

function ChoiceButton({ title, subtitle, icon: Icon, selected, onClick, showCheck }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} className={`relative min-h-24 rounded-3xl border p-4 text-left transition active:scale-[0.98] ${selected ? "border-orange-500 bg-orange-50 ring-4 ring-orange-100" : "border-slate-200 bg-white hover:border-orange-300"}`}>
      {Icon ? <Icon className="mb-2 text-orange-600" size={24} /> : null}
      {showCheck && selected ? <span className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-orange-600 text-white"><Check size={17} /></span> : null}
      <span className="block text-base font-black text-slate-950">{title}</span>
      {subtitle ? <span className="mt-1 block text-xs font-semibold text-slate-500">{subtitle}</span> : null}
    </button>
  );
}

function RoleCard({ item, selected, onClick, compact = false }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} className={`overflow-hidden rounded-3xl border text-left transition active:scale-[0.98] ${selected ? "border-orange-500 bg-orange-50 ring-4 ring-orange-100" : "border-slate-200 bg-white hover:border-orange-300"}`}>
      <Image src={item.image} alt="" width={512} height={512} className={`w-full object-cover ${compact ? "h-28" : "aspect-square"}`} />
      <span className="block p-3">
        <span className="block text-base font-black text-slate-950">{item.role}</span>
        <span className="mt-1 block text-xs font-semibold leading-5 text-slate-600">{item.task}</span>
      </span>
    </button>
  );
}

function YesNoChoices({ value, onChange, language }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <ChoiceButton selected={value === true} onClick={() => onChange(true)} title={localized(language, "Yes", "हाँ", "Haan")} subtitle={localized(language, "I can", "मैं कर सकता/सकती हूँ", "Main kar sakta/sakti hoon")} />
      <ChoiceButton selected={value === false} onClick={() => onChange(false)} title={localized(language, "No", "नहीं", "Nahi")} subtitle={localized(language, "I cannot", "मैं नहीं कर सकता/सकती", "Main nahi kar sakta/sakti")} />
    </div>
  );
}
