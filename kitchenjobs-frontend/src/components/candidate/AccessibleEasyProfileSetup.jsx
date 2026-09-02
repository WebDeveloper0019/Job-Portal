"use client";

import { translateMessage } from "@/i18n/translateMessage";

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
import { candidateDocumentLanguage } from "@/lib/candidateLocale";

const ROLE_CHOICES = [
  { role: "Chef", image: "/images/simple-profile/roles/cook.png", task: { messageKey: "guidedSetup.option_lead_the_kitchen_0" } },
  { role: "Cook", image: "/images/simple-profile/roles/cook.png", task: { messageKey: "guidedSetup.option_cook_food_1" } },
  { role: "Waiter", image: "/images/simple-profile/roles/waiter.png", task: { messageKey: "guidedSetup.option_serve_food_2" } },
  { role: "Kitchen Cleaner", image: "/images/simple-profile/roles/kitchen-cleaner.png", task: { messageKey: "guidedSetup.option_clean_the_kitchen_3" } },
  { role: "Dishwasher", image: "/images/simple-profile/roles/dishwasher.png", task: { messageKey: "guidedSetup.option_wash_dishes_4" } },
  { role: "Kitchen Helper", image: "/images/simple-profile/roles/kitchen-helper.png", task: { messageKey: "guidedSetup.option_prepare_ingredients_and_help_5" } },
  { role: "Food Packing Staff", image: "/images/simple-profile/roles/food-packing.png", task: { messageKey: "guidedSetup.option_pack_food_6" } },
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
  { value: "full_time", messageKey: "guidedSetup.option_full_time_7" },
  { value: "part_time", messageKey: "guidedSetup.option_part_time_8" },
  { value: "internship", messageKey: "guidedSetup.option_internship_9" },
  { value: "contract", messageKey: "guidedSetup.option_contract_10" },
];
const SHIFT_CHOICES = [
  { value: "morning", messageKey: "guidedSetup.option_morning_11" },
  { value: "evening", messageKey: "guidedSetup.option_evening_12" },
  { value: "night", messageKey: "guidedSetup.option_night_13" },
  { value: "rotational", messageKey: "guidedSetup.option_rotational_14" },
  { value: "flexible", messageKey: "guidedSetup.option_flexible_15" },
];
const AVAILABILITY_CHOICES = [
  { value: "actively_looking", messageKey: "guidedSetup.option_actively_looking_16" },
  { value: "open_to_offers", messageKey: "guidedSetup.option_open_to_offers_17" },
  { value: "not_looking", messageKey: "guidedSetup.option_not_looking_now_18" },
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

const formatMoney = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const salaryLabel = (minimum, maximum) => String(minimum) === String(maximum)
  ? formatMoney(minimum)
  : `${formatMoney(minimum)} – ${formatMoney(maximum)}`;
const roleImage = (role = "") => ROLE_IMAGE_GROUPS.find(([pattern]) => pattern.test(role))?.[1] || ROLE_CHOICES[0].image;
const unique = (values) => [...new Map(values
  .map((value) => String(value || "").normalize("NFKC").replace(/\s+/g, " ").trim())
  .filter(Boolean)
  .map((value) => [value.toLocaleLowerCase(), value])).values()];

function describePatch(patch = {}, language = "en") {
  if (patch.preferredLocation) return `${translateMessage(language, "guidedSetup.city_50a9d2")} ${translateEasyOption(patch.preferredLocation, language)}`;
  if (patch.expectedSalaryMin) return translateMessage(language, "guidedSetup.salaryRange", { minimum: formatMoney(patch.expectedSalaryMin), maximum: formatMoney(patch.expectedSalaryMax) });
  if (patch.skills?.length) return `${translateMessage(language, "guidedSetup.skills_8a1e98")} ${patch.skills.map((skill) => translateEasyOption(skill, language)).join(", ")}`;
  if (patch.experience) return `${translateMessage(language, "guidedSetup.experience_632897")} ${translateEasyOption(patch.experience, language)}`;
  if (patch.experienceDescription) return `${translateMessage(language, "guidedSetup.work_details_8711a8")} ${patch.experienceDescription}`;
  if (patch.educationEntries?.length) return `${translateMessage(language, "guidedSetup.education_09ab83")} ${patch.educationEntries[0]?.course || patch.educationEntries[0]?.institute || ""}`;
  if (patch.languageEntries?.length) return `${translateMessage(language, "guidedSetup.languages_9084da")} ${patch.languageEntries.map((item) => item.name).filter(Boolean).join(", ")}`;
  if (patch.bio) return `${translateMessage(language, "guidedSetup.profile_summary_e34825")} ${patch.bio}`;
  if (patch.noticePeriod) return `${translateMessage(language, "guidedSetup.joining_b03cbb")} ${translateEasyOption(patch.noticePeriod, language)}`;
  if (patch.openToRelocate !== undefined) return translateMessage(language, patch.openToRelocate ? "guidedSetup.canRelocate" : "guidedSetup.cannotRelocate");
  if (patch.openToLiveIn !== undefined) return translateMessage(language, patch.openToLiveIn ? "guidedSetup.canLiveIn" : "guidedSetup.cannotLiveIn");
  return translateMessage(language, "guidedSetup.answer_received_ce6a1c");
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
  const spokenLocale = candidateDocumentLanguage(language);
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
    badge: translateMessage(language, "guidedSetup.voice_first_profile_20b848"),
    heading: translateMessage(language, "guidedSetup.easy_profile_setup_6a6c29"),
    subheading: translateMessage(language, "guidedSetup.listen_tap_a_picture_or_24238c"),
    hide: translateMessage(language, "guidedSetup.hide_791812"),
    open: translateMessage(language, "guidedSetup.open_easy_mode_4a462e"),
    listen: translateMessage(language, "guidedSetup.listen_2a59a4"),
    speak: translateMessage(language, "guidedSetup.speak_answer_abc139"),
    stop: translateMessage(language, "guidedSetup.stop_875821"),
    tryAgain: translateMessage(language, "guidedSetup.try_again_a6301c"),
    choose: translateMessage(language, "guidedSetup.choose_a_picture_fb7c21"),
    help: translateMessage(language, "guidedSetup.ask_for_help_ce3838"),
    back: translateMessage(language, "guidedSetup.back_df5352"),
    next: translateMessage(language, "guidedSetup.next_254463"),
    heard: translateMessage(language, "guidedSetup.we_heard_6baff8"),
    correct: translateMessage(language, "guidedSetup.yes_use_this_a32bf4"),
    wrong: translateMessage(language, "guidedSetup.no_speak_again_0aa3ec"),
  };

  const englishQuestions = {
    role: translateMessage(language, "guidedSetup.what_work_do_you_do_b73c5f"),
    city: translateMessage(language, "guidedSetup.where_do_you_want_to_efb238"),
    salary: translateMessage(language, "guidedSetup.how_much_monthly_salary_do_2250b1"),
    jobPreferences: translateMessage(language, "guidedSetup.what_kind_of_job_and_1a2806"),
    skills: translateMessage(language, "guidedSetup.what_work_can_you_do_4e442a"),
    specialties: translateMessage(language, "guidedSetup.add_your_department_cuisine_and_3b6e40"),
    experience: translateMessage(language, "guidedSetup.how_long_have_you_worked_a2c6d7"),
    workHistory: translateMessage(language, "guidedSetup.add_your_latest_work_experience_900c2d"),
    education: translateMessage(language, "guidedSetup.add_education_or_training_dc2fcb"),
    languages: translateMessage(language, "guidedSetup.which_languages_can_you_speak_dd94be"),
    summary: translateMessage(language, "guidedSetup.tell_recruiters_about_yourself_64ba4a"),
    joining: translateMessage(language, "guidedSetup.when_can_you_start_work_915af6"),
    relocate: translateMessage(language, "guidedSetup.can_you_work_in_another_7bf1b7"),
    liveIn: translateMessage(language, "guidedSetup.can_you_stay_where_you_b66e0b"),
    resume: translateMessage(language, "guidedSetup.your_simple_work_profile_is_066c68"),
    review: translateMessage(language, "guidedSetup.check_your_answers_are_they_0706de"),
  };
  const question = englishQuestions[currentMeta.id];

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
    speakText(translateMessage(language, "guidedSetup.to_per_month_449f30", { value0: formatMoney(minimum), value1: formatMoney(maximum) }));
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
    if (saved) speakText(translateMessage(language, "guidedSetup.your_profile_is_saved_467f9f"));
  };

  const startVoice = (mode = "answer") => {
    if (isListening) {
      stopListening();
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError(translateMessage(language, "guidedSetup.voice_is_unavailable_here_please_9729db"));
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
        } else setVoiceError(translateMessage(language, "guidedSetup.please_say_yes_or_no_48f561"));
        return;
      }
      if (mode === "final-confirmation") {
        const answer = alternatives.map(parseVoiceConfirmation).find((value) => value !== null) ?? null;
        if (answer === true) await confirmAndSave();
        else if (answer === false) onStepChange(0);
        else setVoiceError(translateMessage(language, "guidedSetup.please_say_yes_or_no_48f561"));
        return;
      }

      const directPatch = buildDirectVoicePatch(transcript);
      if (directPatch) {
        const parsed = { originalTranscript: transcript, patch: directPatch, confidence: 1 };
        setVoiceDraft(parsed);
        speakText(`${describePatch(directPatch, language)}. ${translateMessage(language, "guidedSetup.is_this_correct_say_yes_0699d6")}`);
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
        setVoiceError(translateMessage(language, "guidedSetup.we_heard_but_could_not_b1798e", { value0: transcript }));
        return;
      }
      if (parsed.resumeIntent) {
        if (parsed.resumeIntent === "upload") onUploadResume();
        else setResumeChoice("generated");
        return;
      }
      setVoiceDraft(parsed);
      const spokenResult = parsed.suggestions?.length
        ? `${translateMessage(language, "guidedSetup.possible_work_495950")}: ${parsed.suggestions.map((item) => bilingualOptionLabel(item.role, language)).join(translateMessage(language, "guidedSetup.or_2704ec"))}`
        : describePatch(parsed.patch, language);
      speakText(`${spokenResult}. ${translateMessage(language, "guidedSetup.is_this_correct_say_yes_0699d6")}`);
    };
    recognition.onerror = (event) => {
      if (event.error === "aborted") return;
      setIsListening(false);
      setVoiceError(event.error === "not-allowed"
        ? translateMessage(language, "guidedSetup.microphone_permission_is_blocked_choose_a7145a")
        : translateMessage(language, "guidedSetup.voice_was_not_clear_try_bb40d8"));
    };
    recognition.onend = () => setIsListening(false);
    try {
      recognition.start();
      voiceTimerRef.current = window.setTimeout(() => {
        stopListening();
        setVoiceError(translateMessage(language, "guidedSetup.listening_stopped_try_again_or_8e0bb8"));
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

  const notSelectedSpeech = translateMessage(language, "guidedSetup.not_selected_18f1a7");
  const primaryEducation = formData.educationEntries?.[0];
  const workHistoryValue = formData.currentCompany || formData.experienceDescription || notSelectedSpeech;
  const educationValue = [primaryEducation?.course, primaryEducation?.institute].filter(Boolean).join(" — ") || notSelectedSpeech;
  const languagesValue = formData.languageEntries?.map((item) => item.name).filter(Boolean).join(", ") || notSelectedSpeech;
  const summaryValue = formData.bio || notSelectedSpeech;
  const jobTypeValue = (formData.jobTypes || []).map((value) => {
    const option = JOB_TYPE_CHOICES.find((item) => item.value === value);
    return option ? translateMessage(language, option.messageKey) : value;
  }).join(", ");
  const shiftOption = SHIFT_CHOICES.find((item) => item.value === formData.preferredShift);
  const jobPreferencesValue = [jobTypeValue, shiftOption ? translateMessage(language, shiftOption.messageKey) : ""].filter(Boolean).join(" • ") || notSelectedSpeech;
  const specialtiesValue = [
    ...(formData.hospitalityDepartments || []),
    ...(formData.cuisineSpecializations || []),
    ...String(formData.certificatesText || "").split(",").map((item) => item.trim()).filter(Boolean),
  ].join(", ") || notSelectedSpeech;
  const reviewItems = [
    [translateMessage(language, "guidedSetup.work_6e18df"), formData.preferredRole || formData.currentRole ? bilingualOptionLabel(formData.preferredRole || formData.currentRole, language) : notSelectedSpeech, "role"],
    [translateMessage(language, "guidedSetup.city_50a9d2"), formData.preferredLocation || formData.city ? translateEasyOption(formData.preferredLocation || formData.city, language) : notSelectedSpeech, "city"],
    [translateMessage(language, "guidedSetup.salary_a0b8dc"), formData.expectedSalaryMin ? salaryLabel(formData.expectedSalaryMin, formData.expectedSalaryMax) : notSelectedSpeech, "salary"],
    [translateMessage(language, "guidedSetup.job_preference_901200"), jobPreferencesValue, "jobPreferences"],
    [translateMessage(language, "guidedSetup.skills_8a1e98"), formData.skills?.length ? formData.skills.map((item) => bilingualOptionLabel(item, language)).join(", ") : notSelectedSpeech, "skills"],
    [translateMessage(language, "guidedSetup.specialties_d9d8b9"), specialtiesValue, "specialties"],
    [translateMessage(language, "guidedSetup.experience_632897"), formData.experience ? bilingualOptionLabel(formData.experience, language) : notSelectedSpeech, "experience"],
    [translateMessage(language, "guidedSetup.work_history_004147"), workHistoryValue, "workHistory"],
    [translateMessage(language, "guidedSetup.education_09ab83"), educationValue, "education"],
    [translateMessage(language, "guidedSetup.languages_9084da"), languagesValue, "languages"],
    [translateMessage(language, "guidedSetup.summary_1ad77d"), summaryValue, "summary"],
    [translateMessage(language, "guidedSetup.joining_b03cbb"), formData.noticePeriod ? bilingualOptionLabel(formData.noticePeriod, language) : notSelectedSpeech, "joining"],
  ];
  const spokenReviewItems = [
    [translateMessage(language, "guidedSetup.work_6e18df"), formData.preferredRole || formData.currentRole ? translateEasyOption(formData.preferredRole || formData.currentRole, language) : notSelectedSpeech],
    [translateMessage(language, "guidedSetup.city_50a9d2"), formData.preferredLocation || formData.city ? translateEasyOption(formData.preferredLocation || formData.city, language) : notSelectedSpeech],
    [translateMessage(language, "guidedSetup.salary_a0b8dc"), formData.expectedSalaryMin ? translateMessage(language, "guidedSetup.salaryRange", { minimum: formatMoney(formData.expectedSalaryMin), maximum: formatMoney(formData.expectedSalaryMax) }) : notSelectedSpeech],
    [translateMessage(language, "guidedSetup.job_preference_901200"), jobPreferencesValue],
    [translateMessage(language, "guidedSetup.skills_8a1e98"), formData.skills?.length ? formData.skills.map((skill) => translateEasyOption(skill, language)).join(", ") : notSelectedSpeech],
    [translateMessage(language, "guidedSetup.specialties_d9d8b9"), specialtiesValue],
    [translateMessage(language, "guidedSetup.experience_632897"), formData.experience ? translateEasyOption(formData.experience, language) : notSelectedSpeech],
    [translateMessage(language, "guidedSetup.work_history_004147"), workHistoryValue],
    [translateMessage(language, "guidedSetup.education_09ab83"), educationValue],
    [translateMessage(language, "guidedSetup.languages_9084da"), languagesValue],
    [translateMessage(language, "guidedSetup.summary_1ad77d"), summaryValue],
    [translateMessage(language, "guidedSetup.joining_b03cbb"), formData.noticePeriod ? translateEasyOption(formData.noticePeriod, language) : notSelectedSpeech],
  ];
  const reviewSentence = spokenReviewItems.map(([label, value]) => `${label}: ${value}`).join(". ");

  const renderStep = () => {
    switch (currentMeta.id) {
      case "role":
        return <><ChoiceGrid>{availableRoleOptions.slice(0, QUICK_OPTION_LIMIT).map((role) => <RoleCard key={role} item={{ role, image: roleImage(role), task: "" }} selected={[formData.preferredRole, formData.currentRole].includes(role)} onClick={() => selectRole(role)} language={language} />)}</ChoiceGrid><MoreOptionsSelect label={translateMessage(language, "guidedSetup.more_job_roles_407bb2")} placeholder={translateMessage(language, "guidedSetup.choose_any_job_role_4fc6a7")} options={availableRoleOptions} value={formData.preferredRole || formData.currentRole} onChange={(role) => selectRole(role)} onCustomSubmit={(role) => { selectRole(role); return true; }} language={language} /></>;
      case "city":
        return <><ChoiceGrid>{cityChoices.map((location) => <ChoiceButton key={location} selected={[formData.preferredLocation, formData.city].includes(location)} onClick={() => selectLocation(location)} title={location} icon={MapPin} language={language} />)}</ChoiceGrid><LocationSearchSelect label={translateMessage(language, "guidedSetup.search_all_indian_cities_or_d52d5e")} placeholder={translateMessage(language, "guidedSetup.type_a_city_or_state_7f9595")} options={availableCityOptions} stateNames={indiaStateNames} value={formData.preferredLocation || formData.city} onSelect={selectLocation} language={language} /></>;
      case "salary":
        return <><ChoiceGrid>{SALARY_CHOICES.slice(0, QUICK_OPTION_LIMIT).map(([minimum, maximum]) => <ChoiceButton key={minimum} selected={String(formData.expectedSalaryMin) === String(minimum)} onClick={() => { updateAndResetReview({ salaryPeriod: "monthly", expectedSalaryMin: String(minimum), expectedSalaryMax: String(maximum) }); speakSalaryRange(minimum, maximum); }} title={salaryLabel(minimum, maximum)} subtitle={translateMessage(language, "guidedSetup.per_month_e415be")} language={language} />)}</ChoiceGrid><MoreOptionsSelect label={translateMessage(language, "guidedSetup.more_salary_ranges_5dac8b")} placeholder={translateMessage(language, "guidedSetup.choose_another_monthly_salary_ed8f36")} options={MORE_SALARY_CHOICES.map(([minimum, maximum]) => ({ value: `${minimum}|${maximum}`, label: salaryLabel(minimum, maximum) }))} value={formData.expectedSalaryMin && formData.expectedSalaryMax ? `${formData.expectedSalaryMin}|${formData.expectedSalaryMax}` : ""} onChange={(range) => { const [minimum, maximum] = range.split("|"); updateAndResetReview({ salaryPeriod: "monthly", expectedSalaryMin: minimum, expectedSalaryMax: maximum }); speakSalaryRange(minimum, maximum); }} customRange customLabel={translateMessage(language, "guidedSetup.minimum_monthly_salary_a56cae")} customSecondLabel={translateMessage(language, "guidedSetup.maximum_monthly_salary_bf5083")} customInputMode="numeric" customInputType="number" customMin={1000} customMax={1000000} customStep={1} customValidationMessage={translateMessage(language, "guidedSetup.enter_a_valid_range_from_767bf3")} onCustomSubmit={(minimumSalary, maximumSalary) => { const minimum = Number(minimumSalary); const maximum = Number(maximumSalary); if (!Number.isInteger(minimum) || !Number.isInteger(maximum) || minimum < 1000 || maximum > 1000000 || maximum < minimum) return false; updateAndResetReview({ salaryPeriod: "monthly", expectedSalaryMin: String(minimum), expectedSalaryMax: String(maximum) }); speakSalaryRange(minimum, maximum); return true; }} language={language} /></>;
      case "jobPreferences":
        return <div className="space-y-3"><CompactChoiceSection label={translateMessage(language, "guidedSetup.job_type_choose_more_than_39ca4b")} options={JOB_TYPE_CHOICES} selectedValues={formData.jobTypes || []} language={language} onSelect={(value) => toggleProfileArrayValue("jobTypes", value, 4)} /><CompactChoiceSection label={translateMessage(language, "guidedSetup.preferred_shift_f4039d")} options={SHIFT_CHOICES} selectedValues={formData.preferredShift ? [formData.preferredShift] : []} language={language} onSelect={(preferredShift) => updateAndResetReview({ preferredShift: formData.preferredShift === preferredShift ? "" : preferredShift })} /><CompactChoiceSection label={translateMessage(language, "guidedSetup.job_search_status_f1b150")} options={AVAILABILITY_CHOICES} selectedValues={[formData.availabilityStatus || "actively_looking"]} language={language} onSelect={(availabilityStatus) => updateAndResetReview({ availabilityStatus })} /></div>;
      case "skills":
        return <><ChoiceGrid>{skillChoices.map((skill) => <ChoiceButton key={skill} selected={(formData.skills || []).some((item) => item.toLowerCase() === skill.toLowerCase())} onClick={() => { setReviewConfirmed(false); onToggleSkill(skill); speakOption(skill); }} title={skill} showCheck language={language} />)}</ChoiceGrid><MoreOptionsSelect label={translateMessage(language, "guidedSetup.more_skills_d3299f")} placeholder={translateMessage(language, "guidedSetup.add_another_skill_84444f")} options={availableSkillOptions} onChange={(skill) => { if (!(formData.skills || []).some((item) => item.toLowerCase() === skill.toLowerCase())) onToggleSkill(skill); setReviewConfirmed(false); speakOption(skill); }} onCustomSubmit={(skill) => { if (!(formData.skills || []).some((item) => item.toLowerCase() === skill.toLowerCase())) onToggleSkill(skill); setReviewConfirmed(false); speakOption(skill); return true; }} language={language} /></>;
      case "specialties":
        return <div className="space-y-2.5"><CompactAddSelect label={translateMessage(language, "guidedSetup.hospitality_department_52bc53")} placeholder={translateMessage(language, "guidedSetup.choose_department_4a2661")} options={DEPARTMENT_CHOICES} selectedValues={formData.hospitalityDepartments || []} onAdd={(value) => toggleProfileArrayValue("hospitalityDepartments", value, 10)} onRemove={(value) => toggleProfileArrayValue("hospitalityDepartments", value, 10)} language={language} /><CompactAddSelect label={translateMessage(language, "guidedSetup.cuisine_specialization_1b3eca")} placeholder={translateMessage(language, "guidedSetup.choose_cuisine_880c24")} options={CUISINE_CHOICES} selectedValues={formData.cuisineSpecializations || []} onAdd={(value) => toggleProfileArrayValue("cuisineSpecializations", value, 15)} onRemove={(value) => toggleProfileArrayValue("cuisineSpecializations", value, 15)} language={language} /><CompactField label={translateMessage(language, "guidedSetup.certificates_optional_separated_by_commas_f7239f")} value={formData.certificatesText} onChange={(certificatesText) => updateAndResetReview({ certificatesText })} /></div>;
      case "experience":
        return <><ChoiceGrid>{EXPERIENCE_CHOICES.slice(0, QUICK_OPTION_LIMIT).map((experience) => <ChoiceButton key={experience} selected={formData.experience === experience} onClick={() => { updateAndResetReview({ experience }); speakOption(experience); }} title={experience} language={language} />)}</ChoiceGrid><MoreOptionsSelect label={translateMessage(language, "guidedSetup.more_experience_options_07151d")} placeholder={translateMessage(language, "guidedSetup.choose_your_exact_experience_23a168")} options={MORE_EXPERIENCE_CHOICES} value={formData.experience} onChange={(experience) => { updateAndResetReview({ experience }); speakOption(experience); }} customLabel={translateMessage(language, "guidedSetup.enter_experience_in_years_0_045be0")} customInputMode="decimal" customInputType="number" customMin={0} customMax={50} customStep={0.5} customValidationMessage={translateMessage(language, "guidedSetup.enter_a_valid_experience_from_6145ec")} onCustomSubmit={(experience) => { const years = Number(experience); if (!Number.isFinite(years) || years < 0 || years > 50 || years * 2 !== Math.round(years * 2)) return false; const experienceLabel = `${years} ${years === 1 ? "Year" : "Years"}`; updateAndResetReview({ experience: experienceLabel }); speakOption(experienceLabel); return true; }} language={language} /></>;
      case "workHistory":
        return <div><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold text-slate-500">{translateMessage(language, "guidedSetup.add_your_latest_job_only_e40c80")}</p><button type="button" onClick={() => updateAndResetReview({ experience: "Fresher", currentCompany: "", experienceCity: "", experienceStartDate: "", experienceEndDate: "", experienceDescription: "", reportingTo: "" })} className="min-h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-black text-slate-700">{translateMessage(language, "guidedSetup.fresher_no_work_history_8787dd")}</button></div><div className="grid gap-2 sm:grid-cols-2"><CompactField label={translateMessage(language, "guidedSetup.job_title_010012")} value={formData.currentRole} onChange={(currentRole) => updateAndResetReview({ currentRole })} /><CompactField label={translateMessage(language, "guidedSetup.company_or_outlet_0eb679")} value={formData.currentCompany} onChange={(currentCompany) => updateAndResetReview({ currentCompany })} /><CompactField label={translateMessage(language, "guidedSetup.work_city_a5213e")} value={formData.experienceCity} onChange={(experienceCity) => updateAndResetReview({ experienceCity })} /><CompactField label={translateMessage(language, "guidedSetup.reporting_manager_optional_fa249a")} value={formData.reportingTo} onChange={(reportingTo) => updateAndResetReview({ reportingTo })} /></div><CompactTextarea label={translateMessage(language, "guidedSetup.what_work_did_you_do_7c1a19")} value={formData.experienceDescription} maxLength={1000} onChange={(experienceDescription) => updateAndResetReview({ experienceDescription })} /></div>;
      case "education":
        return <div><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold text-slate-500">{translateMessage(language, "guidedSetup.add_your_highest_education_course_691dd2")}</p><button type="button" onClick={() => updateAndResetReview({ educationEntries: [] })} className={`min-h-8 rounded-lg border px-2.5 text-[11px] font-black ${!formData.educationEntries?.length ? "border-orange-400 bg-orange-50 text-orange-800" : "border-slate-200 bg-white text-slate-700"}`}>{translateMessage(language, "guidedSetup.no_formal_education_3b0ccb")}</button></div><div className="grid gap-2 sm:grid-cols-2"><CompactField label={translateMessage(language, "guidedSetup.course_or_qualification_9115c7")} value={primaryEducation?.course || ""} onChange={(value) => updatePrimaryEducation("course", value)} /><CompactField label={translateMessage(language, "guidedSetup.institute_ea47b9")} value={primaryEducation?.institute || ""} onChange={(value) => updatePrimaryEducation("institute", value)} /><label className="block"><span className="mb-1 block text-[11px] font-black uppercase tracking-wide text-slate-500">{translateMessage(language, "guidedSetup.education_type_6b48f6")}</span><select value={primaryEducation?.level || "other"} onChange={(event) => updatePrimaryEducation("level", event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-orange-500"><option value="10th">10th</option><option value="12th">12th</option><option value="diploma">{translateMessage(language, "guidedSetup.diploma_9f2cc0")}</option><option value="degree">{translateMessage(language, "guidedSetup.degree_660820")}</option><option value="certification">{translateMessage(language, "guidedSetup.certificate_training_95165a")}</option><option value="other">{translateMessage(language, "guidedSetup.other_e6834a")}</option></select></label><CompactField label={translateMessage(language, "guidedSetup.completion_year_5a9700")} value={primaryEducation?.endYear || ""} type="number" min="1950" max={String(new Date().getFullYear() + 10)} onChange={(value) => updatePrimaryEducation("endYear", value)} /></div></div>;
      case "languages": {
        const rows = formData.languageEntries?.length ? formData.languageEntries : [{ id: "easy-language-new", name: "", level: "conversational" }];
        return <div className="space-y-2"><p className="text-xs font-semibold text-slate-500">{translateMessage(language, "guidedSetup.add_up_to_five_languages_f034d0")}</p>{rows.map((entry, index) => <div key={entry.id || index} className="grid grid-cols-[minmax(0,1fr)_44px] gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(120px,0.7fr)_44px]"><input value={entry.name} onChange={(event) => { if (!formData.languageEntries?.length) updateAndResetReview({ languageEntries: [{ id: `easy-language-${Date.now()}`, name: event.target.value, level: "conversational" }] }); else updateLanguageEntry(index, "name", event.target.value); }} placeholder={translateMessage(language, "guidedSetup.language_c73a1c")} aria-label={translateMessage(language, "guidedSetup.language_c73a1c")} className="h-11 min-w-0 rounded-xl border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-orange-500" /><select value={entry.level} onChange={(event) => updateLanguageEntry(index, "level", event.target.value)} aria-label={translateMessage(language, "guidedSetup.speaking_level_0eb827")} className="col-span-2 row-start-2 h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-2 text-sm font-bold outline-none focus:border-orange-500 sm:col-span-1 sm:row-start-auto"><option value="basic">{translateMessage(language, "guidedSetup.basic_b69ca3")}</option><option value="conversational">{translateMessage(language, "guidedSetup.conversational_b70dc1")}</option><option value="professional">{translateMessage(language, "guidedSetup.professional_ac828e")}</option><option value="fluent">{translateMessage(language, "guidedSetup.fluent_5ad2a2")}</option><option value="native">{translateMessage(language, "guidedSetup.native_c8f3c4")}</option></select><button type="button" onClick={() => removeLanguageEntry(index)} aria-label={translateMessage(language, "guidedSetup.remove_language_b1907c")} className="col-start-2 row-start-1 h-11 rounded-xl border border-slate-200 text-slate-500 sm:col-start-auto sm:row-start-auto"><X className="mx-auto" size={16} /></button></div>)}<button type="button" onClick={addLanguageEntry} disabled={(formData.languageEntries || []).length >= 5} className="min-h-11 rounded-xl border border-dashed border-orange-300 px-3 text-xs font-black text-orange-700 disabled:opacity-40">+ {translateMessage(language, "guidedSetup.add_language_9d8b65")}</button></div>;
      }
      case "summary":
        return <div><p className="mb-2 text-xs font-semibold text-slate-500">{translateMessage(language, "guidedSetup.write_2_4_short_lines_d3db3e")}</p><CompactTextarea label={translateMessage(language, "guidedSetup.profile_summary_e34825")} value={formData.bio} maxLength={1000} rows={4} onChange={(bio) => updateAndResetReview({ bio })} /></div>;
      case "joining":
        return <><ChoiceGrid>{JOINING_CHOICES.slice(0, QUICK_OPTION_LIMIT).map((noticePeriod) => <ChoiceButton key={noticePeriod} selected={formData.noticePeriod === noticePeriod} onClick={() => { updateAndResetReview({ noticePeriod }); speakOption(noticePeriod); }} title={noticePeriod} language={language} />)}</ChoiceGrid><MoreOptionsSelect label={translateMessage(language, "guidedSetup.more_joining_options_222ae0")} placeholder={translateMessage(language, "guidedSetup.choose_when_you_can_join_1f7b9f")} options={MORE_JOINING_CHOICES} value={formData.noticePeriod} onChange={(noticePeriod) => { updateAndResetReview({ noticePeriod }); speakOption(noticePeriod); }} onCustomSubmit={(noticePeriod) => { updateAndResetReview({ noticePeriod }); speakOption(noticePeriod); return true; }} language={language} /></>;
      case "relocate":
        return <YesNoChoices value={formData.openToRelocate} onChange={(openToRelocate) => { updateAndResetReview({ openToRelocate }); speakText(translateMessage(language, openToRelocate ? "guidedSetup.yes" : "guidedSetup.no")); }} language={language} />;
      case "liveIn":
        return <YesNoChoices value={formData.openToLiveIn} onChange={(openToLiveIn) => { updateAndResetReview({ openToLiveIn }); speakText(translateMessage(language, openToLiveIn ? "guidedSetup.yes" : "guidedSetup.no")); }} language={language} />;
      case "resume":
        return (
          <div className="grid gap-2.5 sm:grid-cols-2">
            <button type="button" onClick={() => { setResumeChoice("generated"); speakText(translateMessage(language, "guidedSetup.we_will_create_your_work_a8c068")); }} className={`min-h-28 rounded-2xl border p-4 text-left ${resumeChoice === "generated" ? "border-orange-500 bg-orange-50 ring-2 ring-orange-100" : "border-slate-200 bg-white"}`}>
              <FileText className="text-orange-600" size={26} />
              <span className="mt-2 block text-base font-black text-slate-950">{translateMessage(language, "guidedSetup.create_from_my_answers_132b1f")}</span>
              <span className="mt-1 block text-xs font-semibold text-slate-600">{translateMessage(language, "guidedSetup.no_document_is_needed_64e5c8")}</span>
            </button>
            <button type="button" onClick={() => { setResumeChoice("upload"); onUploadResume(); }} className={`min-h-28 rounded-2xl border p-4 text-left ${resumeChoice === "upload" ? "border-orange-500 bg-orange-50 ring-2 ring-orange-100" : "border-slate-200 bg-white"}`}>
              <Upload className="text-orange-600" size={26} />
              <span className="mt-2 block text-base font-black text-slate-950">{translateMessage(language, "guidedSetup.i_already_have_a_work_8593e6")}</span>
              <span className="mt-1 block text-xs font-semibold text-slate-600">{translateMessage(language, "guidedSetup.choose_it_from_this_phone_4f36ca")}</span>
            </button>
            <button type="button" onClick={() => onStepChange(STEP_META.length - 1)} className="sm:col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-black text-white">
              <FileText size={19} /> {translateMessage(language, "guidedSetup.continue_to_final_check_3f6cee")}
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
            <button type="button" onClick={() => speakText(`${reviewSentence}. ${translateMessage(language, "guidedSetup.is_this_correct_say_yes_0699d6")}`)} className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 text-xs font-black text-orange-800">
              <Volume2 size={19} /> {translateMessage(language, "guidedSetup.hear_all_my_answers_70a087")}
            </button>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <button type="button" disabled={isSaving} onClick={confirmAndSave} className="min-h-12 rounded-xl bg-emerald-700 px-4 text-sm font-black text-white disabled:opacity-60">
                <Check className="mr-2 inline" size={21} /> {isSaving ? "Saving…" : translateMessage(language, "guidedSetup.yes_save_my_profile_0b0660")}
              </button>
              <button type="button" onClick={() => { setReviewConfirmed(false); onStepChange(0); }} className="min-h-12 rounded-xl border border-slate-300 bg-white px-4 text-sm font-black text-slate-800">
                <X className="mr-2 inline" size={21} /> {translateMessage(language, "guidedSetup.no_change_an_answer_3d8810")}
              </button>
            </div>
            {reviewConfirmed && message ? (
              <div className="mt-3 rounded-2xl bg-emerald-50 p-3">
                <p className="text-sm font-bold text-emerald-800">{message}</p>
                <button type="button" onClick={onOpenProfileResume} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-black text-white">
                  <FileText size={18} /> {translateMessage(language, "guidedSetup.open_my_simple_r_sum_8d872b")}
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
              <button type="button" onClick={() => startVoice("draft-confirmation")} className="mt-1.5 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-black text-emerald-900"><Mic size={15} /> {translateMessage(language, "guidedSetup.say_yes_or_no_1ab046")}</button>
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
              <span className="ml-3 shrink-0 text-[10px] font-black uppercase text-slate-400">{stateNames.has(location.toLowerCase()) ? translateMessage(language, "guidedSetup.state_1c04be") : translateMessage(language, "guidedSetup.city_50a9d2")}</span>
            </button>
          )) : <p className="px-2.5 py-2 text-xs font-bold text-slate-500">{translateMessage(language, "guidedSetup.no_indian_city_or_state_d35f5e")}</p>}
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
      setCustomError(customValidationMessage || translateMessage(language, "guidedSetup.enter_a_valid_value_bb5baf"));
      return;
    }
    const secondAnswer = customSecondValue.trim();
    if (customRange && !secondAnswer) {
      setCustomError(customValidationMessage || translateMessage(language, "guidedSetup.enter_a_valid_value_bb5baf"));
      return;
    }
    const accepted = onCustomSubmit?.(answer, secondAnswer);
    if (accepted !== false) {
      setCustomValue("");
      setCustomSecondValue("");
      setCustomError("");
      setIsCustomOpen(false);
    } else {
      setCustomError(customValidationMessage || translateMessage(language, "guidedSetup.enter_a_valid_value_bb5baf"));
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
          {onCustomSubmit ? <option value="__custom__">{translateMessage(language, "guidedSetup.other_type_my_own_ee4f39")}</option> : null}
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
            {translateMessage(language, "guidedSetup.add_19d636")}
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
          return <button key={option.value} type="button" aria-pressed={selected} onClick={() => onSelect(option.value)} className={`min-h-9 rounded-xl border px-3 text-xs font-black ${selected ? "border-orange-500 bg-orange-50 text-orange-800 ring-1 ring-orange-100" : "border-slate-200 bg-white text-slate-700"}`}>{translateMessage(language, option.messageKey)}</button>;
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
        {compact ? <span className="mt-0.5 line-clamp-2 block text-[10px] font-semibold leading-4 text-slate-600">{item.task?.messageKey ? translateMessage(language, item.task.messageKey) : null}</span> : null}
      </span>
    </button>
  );
}

function YesNoChoices({ value, onChange, language }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <ChoiceButton selected={value === true} onClick={() => onChange(true)} title={translateMessage(language, "guidedSetup.yes_583b6f")} subtitle={translateMessage(language, "guidedSetup.i_can_aa3a3a")} />
      <ChoiceButton selected={value === false} onClick={() => onChange(false)} title={translateMessage(language, "guidedSetup.no_513e1e")} subtitle={translateMessage(language, "guidedSetup.i_cannot_3becbc")} />
    </div>
  );
}
