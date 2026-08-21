const questionTranslations = {
  "default-total-experience": {
    hi: "आपके पास हॉस्पिटैलिटी का कितने वर्षों का संबंधित अनुभव है?",
    hinglish: "Aapke paas relevant hospitality experience kitne saal ka hai?",
  },
  "default-notice-period": {
    hi: "आप काम कब शुरू कर सकते हैं?",
    hinglish: "Aap job kab join kar sakte hain?",
  },
  "default-shift": {
    hi: "क्या आप बदलती या देर रात की शिफ्ट में काम कर सकते हैं?",
    hinglish: "Kya aap rotational ya late shift me kaam kar sakte hain?",
  },
  "default-expected-salary": {
    hi: "आपका अपेक्षित वेतन कितना है?",
    hinglish: "Aapki expected salary kitni hai?",
  },
  "default-education": {
    hi: "आप अभी क्या पढ़ रहे हैं या हाल ही में क्या पूरा किया है?",
    hinglish: "Aap abhi kya padh rahe hain ya recently kya complete kiya hai?",
  },
  "default-start-date": {
    hi: "आप इंटर्नशिप कब शुरू कर सकते हैं?",
    hinglish: "Aap internship kab start kar sakte hain?",
  },
  "default-duration": {
    hi: "आप इस इंटर्नशिप के लिए कितने समय तक उपलब्ध हैं?",
    hinglish: "Aap is internship ke liye kitne time tak available hain?",
  },
  "default-interest": {
    hi: "आप यह इंटर्नशिप क्यों करना चाहते हैं?",
    hinglish: "Aap ye internship kyun karna chahte hain?",
  },
};

const optionTranslations = {
  Fresher: { hi: "फ्रेशर", hinglish: "Fresher" },
  "0-1 Years": { hi: "0-1 वर्ष", hinglish: "0-1 saal" },
  "1-2 Years": { hi: "1-2 वर्ष", hinglish: "1-2 saal" },
  "2-4 Years": { hi: "2-4 वर्ष", hinglish: "2-4 saal" },
  "5+ Years": { hi: "5+ वर्ष", hinglish: "5+ saal" },
  Immediate: { hi: "तुरंत", hinglish: "Turant" },
  "Within 7 days": { hi: "7 दिनों के भीतर", hinglish: "7 din ke andar" },
  "Within 15 days": { hi: "15 दिनों के भीतर", hinglish: "15 din ke andar" },
  "Within 30 days": { hi: "30 दिनों के भीतर", hinglish: "30 din ke andar" },
  "More than 30 days": { hi: "30 दिनों से अधिक", hinglish: "30 din se zyada" },
  Yes: { hi: "हां", hinglish: "Haan" },
  No: { hi: "नहीं", hinglish: "Nahi" },
  "1 Month": { hi: "1 महीना", hinglish: "1 mahina" },
  "2-3 Months": { hi: "2-3 महीने", hinglish: "2-3 mahine" },
  "4-6 Months": { hi: "4-6 महीने", hinglish: "4-6 mahine" },
  "6+ Months": { hi: "6+ महीने", hinglish: "6+ mahine" },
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
