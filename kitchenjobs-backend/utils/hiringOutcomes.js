export const JOB_CLOSURE_REASONS = Object.freeze([
  "position_filled",
  "hiring_cancelled",
  "requirement_changed",
  "no_suitable_candidate",
  "closed_without_hiring",
]);

export const APPLICATION_REJECTION_REASONS = Object.freeze([
  "position_filled",
  "skills_mismatch",
  "experience_mismatch",
  "availability_mismatch",
  "location_mismatch",
  "compensation_mismatch",
  "hiring_cancelled",
  "requirement_changed",
  "no_suitable_candidate",
  "other",
]);

const messages = Object.freeze({
  en: {
    position_filled: "The employer has filled this position with another candidate.",
    skills_mismatch: "The employer selected candidates whose skills more closely match this role.",
    experience_mismatch: "The employer selected candidates whose experience more closely matches this role.",
    availability_mismatch: "The availability required for this role did not match your application.",
    location_mismatch: "The location requirements for this role did not match your application.",
    compensation_mismatch: "The compensation expectations for this role did not align.",
    hiring_cancelled: "The employer has cancelled hiring for this position.",
    requirement_changed: "The employer's hiring requirement changed and this position was closed.",
    no_suitable_candidate: "The employer closed this hiring process without selecting a candidate.",
    closed_without_hiring: "The employer closed this position without completing a hire.",
    other: "The employer decided not to progress this application.",
    hired: "The employer recorded you as hired for this position.",
  },
  hi: {
    position_filled: "नियोक्ता ने इस पद के लिए किसी अन्य उम्मीदवार का चयन कर लिया है।",
    skills_mismatch: "नियोक्ता ने ऐसे उम्मीदवार चुने जिनके कौशल इस भूमिका से अधिक मेल खाते हैं।",
    experience_mismatch: "नियोक्ता ने ऐसे उम्मीदवार चुने जिनका अनुभव इस भूमिका से अधिक मेल खाता है।",
    availability_mismatch: "इस भूमिका के लिए जरूरी उपलब्धता आपके आवेदन से मेल नहीं खाई।",
    location_mismatch: "इस भूमिका की स्थान संबंधी जरूरतें आपके आवेदन से मेल नहीं खाईं।",
    compensation_mismatch: "इस भूमिका के वेतन और आपकी अपेक्षाओं में मेल नहीं था।",
    hiring_cancelled: "नियोक्ता ने इस पद के लिए भर्ती रद्द कर दी है।",
    requirement_changed: "नियोक्ता की जरूरत बदल गई है और यह पद बंद कर दिया गया है।",
    no_suitable_candidate: "नियोक्ता ने किसी उम्मीदवार का चयन किए बिना भर्ती प्रक्रिया बंद कर दी है।",
    closed_without_hiring: "नियोक्ता ने भर्ती पूरी किए बिना यह पद बंद कर दिया है।",
    other: "नियोक्ता ने इस आवेदन को आगे न बढ़ाने का निर्णय लिया है।",
    hired: "नियोक्ता ने इस पद के लिए आपको नियुक्त दर्ज किया है।",
  },
});

export const getCandidateOutcomeMessage = (reasonCode, locale = "en") =>
  messages[locale === "hi" ? "hi" : "en"][reasonCode] ||
  messages[locale === "hi" ? "hi" : "en"].other;

export const getRemainingApplicationReason = (closureReason) =>
  closureReason === "position_filled" ? "position_filled" : closureReason;

export const normalizeCandidateMessage = (value) =>
  String(value || "").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, 500);

export const normalizeInternalNote = (value) =>
  String(value || "").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, 1000);
