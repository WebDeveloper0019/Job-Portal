const questionTranslations = {
  "default-total-experience": {
    hi: "आपके पास हॉस्पिटैलिटी का कितने वर्षों का संबंधित अनुभव है?",
  },
  "default-notice-period": {
    hi: "आप काम कब शुरू कर सकते हैं?",
  },
  "default-shift": {
    hi: "क्या आप बदलती या देर रात की शिफ्ट में काम कर सकते हैं?",
  },
  "default-expected-salary": {
    hi: "आपका अपेक्षित वेतन कितना है?",
  },
  "default-education": {
    hi: "आप अभी क्या पढ़ रहे हैं या हाल ही में क्या पूरा किया है?",
  },
  "default-start-date": {
    hi: "आप इंटर्नशिप कब शुरू कर सकते हैं?",
  },
  "default-duration": {
    hi: "आप इस इंटर्नशिप के लिए कितने समय तक उपलब्ध हैं?",
  },
  "default-interest": {
    hi: "आप यह इंटर्नशिप क्यों करना चाहते हैं?",
  },
};

const optionTranslations = {
  Fresher: { hi: "फ्रेशर" },
  "0-1 Years": { hi: "0-1 वर्ष" },
  "1-2 Years": { hi: "1-2 वर्ष" },
  "2-4 Years": { hi: "2-4 वर्ष" },
  "5+ Years": { hi: "5+ वर्ष" },
  Immediate: { hi: "तुरंत" },
  "Within 7 days": { hi: "7 दिनों के भीतर" },
  "Within 15 days": { hi: "15 दिनों के भीतर" },
  "Within 30 days": { hi: "30 दिनों के भीतर" },
  "More than 30 days": { hi: "30 दिनों से अधिक" },
  Yes: { hi: "हां" },
  No: { hi: "नहीं" },
  "1 Month": { hi: "1 महीना" },
  "2-3 Months": { hi: "2-3 महीने" },
  "4-6 Months": { hi: "4-6 महीने" },
  "6+ Months": { hi: "6+ महीने" },
};

export const translateScreeningQuestion = (question = {}, language = "en") => {
  if (language === "en") return String(question.question || "");
  return (
    questionTranslations[String(question.id || "")]?.[language] ||
    (language === "hi" ? String(question.translatedQuestion || "") : "") ||
    String(question.question || "")
  );
};

export const translateScreeningOption = (
  option,
  language = "en",
  translatedOption = ""
) => {
  const source = String(option || "");
  if (language === "en") return source;
  return (
    optionTranslations[source]?.[language] ||
    (language === "hi" ? String(translatedOption || "") : "") ||
    source
  );
};
