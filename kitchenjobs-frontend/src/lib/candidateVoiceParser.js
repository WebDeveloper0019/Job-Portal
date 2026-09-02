const clean = (value = "") =>
  String(value)
    .normalize("NFKC")
    .toLocaleLowerCase()
    // Keep combining marks; Indic vowel signs are separate Unicode marks.
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const containsPhrase = (text, phrase) => {
  const normalizedPhrase = clean(phrase);
  return Boolean(
    normalizedPhrase &&
      (` ${text} `.includes(` ${normalizedPhrase} `) ||
        text.includes(normalizedPhrase))
  );
};

const stemToken = (token) =>
  token
    .replace(/(?:ना|ने|नी|ता|ते|ती|था|थे|थी)$/u, "");

const containsStemmedPhrase = (text, phrase) => {
  if (containsPhrase(text, phrase)) return true;
  const textStems = clean(text).split(" ").map(stemToken);
  const phraseStems = clean(phrase).split(" ").map(stemToken);
  if (!phraseStems.length) return false;
  return phraseStems.every((stem) =>
    textStems.some(
      (candidate) =>
        stem.length >= 2 &&
        candidate.length >= 2 &&
        (candidate === stem ||
          candidate.startsWith(stem) ||
          stem.startsWith(candidate))
    )
  );
};

const ROLE_ALIASES = [
  ["Kitchen Cleaner", [
    "\u0938\u092b\u093e\u0908", "\u0938\u093e\u092b \u0938\u092b\u093e\u0908",
    "\u0915\u093f\u091a\u0928 \u0915\u0940 \u0938\u092b\u093e\u0908",
    "\u0915\u093f\u091a\u0928 \u0938\u092b\u093e\u0908",
    "\u0930\u0938\u094b\u0908 \u0915\u0940 \u0938\u092b\u093e\u0908",
    "\u0930\u0938\u094b\u0908 \u0938\u093e\u092b",
    "\u0938\u092b\u093e\u0908 \u0915\u0930\u0924\u093e",
  ]],
  ["Dishwasher", [
    "\u092c\u0930\u094d\u0924\u0928", "\u0921\u093f\u0936\u0935\u0949\u0936\u0930",
    "\u092c\u0930\u094d\u0924\u0928 \u0927\u094b\u0924\u093e", "\u092c\u0930\u094d\u0924\u0928 \u0927\u094b\u0928\u093e",
    "\u092a\u094d\u0932\u0947\u091f \u0927\u094b\u0924\u093e", "\u092c\u0930\u094d\u0924\u0928 \u0938\u093e\u092b",
  ]],
  ["Kitchen Helper", [
    "\u0939\u0947\u0932\u094d\u092a\u0930", "\u0915\u093f\u091a\u0928 \u0939\u0947\u0932\u094d\u092a",
    "\u0915\u093f\u091a\u0928 \u0939\u0947\u0932\u094d\u092a\u0930", "\u0930\u0938\u094b\u0908 \u092e\u0947\u0902 \u092e\u0926\u0926",
    "\u0936\u0947\u092b \u0915\u0940 \u092e\u0926\u0926", "\u0915\u0941\u0915 \u0915\u0940 \u092e\u0926\u0926",
  ]],
  ["Vegetable Cutter", [
    "\u0938\u092c\u094d\u091c\u0940 \u0915\u093e\u091f\u0928\u093e", "\u0935\u0947\u091c\u093f\u091f\u0947\u092c\u0932 \u0915\u091f\u0930",
    "\u0938\u092c\u094d\u091c\u0940 \u0915\u093e\u091f\u0924\u093e", "\u0938\u092c\u094d\u091c\u0940 \u0915\u093e\u091f\u0928\u093e",
    "\u0938\u092c\u094d\u091c\u093f\u092f\u093e\u0902 \u0915\u093e\u091f\u0924\u093e",
    "मूली काटना", "मूली काटने वाला", "आलू काटना", "आलू काटने वाला",
    "प्याज काटना", "प्याज़ काटना", "टमाटर काटना", "गाजर काटना", "गोभी काटना",
  ]],
  ["Poultry Cutter", [
    "chicken cutting", "chicken cutter", "poultry cutting",
    "मुर्गी काटना", "मुर्गी काटने वाला", "मुर्गा काटना", "मुर्गा काटने वाला",
    "चिकन काटना", "चिकन काटने वाला", "मूजी काटने वाला", "मुजी काटने वाला",
  ]],
  ["Meat Cutter", [
    "meat cutting", "meat cutter", "butcher work",
    "मीट काटना", "मीट काटने वाला", "मांस काटना", "मांस काटने वाला",
    "गोश्त काटना", "कसाई का काम",
  ]],
  ["Fish Cutter", [
    "fish cutting", "fish cutter", "मछली काटना", "मछली काटने वाला",
    "फिश काटना", "फिश कटर",
  ]],
  ["Tandoor Chef", [
    "\u0924\u0902\u0926\u0942\u0930", "\u0924\u0902\u0926\u0942\u0930\u0940", "\u0930\u094b\u091f\u0940 \u0932\u0917\u093e\u0924\u093e",
    "\u0928\u093e\u0928 \u092c\u0928\u093e\u0924\u093e", "\u0924\u0902\u0926\u0942\u0930\u0940 \u0930\u094b\u091f\u0940",
  ]],
  ["Cook", [
    "\u0916\u093e\u0928\u093e \u092c\u0928\u093e\u0924\u093e", "\u0916\u093e\u0928\u093e \u092c\u0928\u093e\u0928\u093e",
    "\u0930\u0938\u094b\u0907\u092f\u093e", "\u092c\u093e\u0935\u0930\u094d\u091a\u0940",
  ]],
  ["Food Packing Staff", [
    "\u0916\u093e\u0928\u093e \u092a\u0948\u0915", "\u092b\u0942\u0921 \u092a\u0948\u0915\u093f\u0902\u0917",
    "\u092a\u0948\u0915\u093f\u0902\u0917 \u0915\u0930\u0924\u093e",
  ]],
  ["Waiter", [
    "\u0916\u093e\u0928\u093e \u092a\u0930\u094b\u0938\u0924\u093e", "\u091f\u0947\u092c\u0932 \u0938\u0930\u094d\u0935\u093f\u0938",
    "\u0935\u0947\u091f\u0930", "\u0917\u094d\u0930\u093e\u0939\u0915 \u0915\u094b \u0916\u093e\u0928\u093e",
  ]],
  ["Bakery Chef", [
    "\u0915\u0947\u0915 \u092c\u0928\u093e\u0924\u093e", "\u092c\u094d\u0930\u0947\u0921 \u092c\u0928\u093e\u0924\u093e",
    "\u092c\u0947\u0915\u0930\u0940 \u0915\u093e \u0915\u093e\u092e", "\u092a\u0947\u0938\u094d\u091f\u094d\u0930\u0940",
  ]],
  ["Chinese Fast Food Cook", [
    "chinese fast food", "chinese cook", "chowmein", "manchurian",
    "\u091a\u093e\u0907\u0928\u0940\u0938", "\u091a\u093e\u0907\u0928\u0940\u091c",
    "\u091a\u093e\u0907\u0928\u0940\u091c\u093c", "\u091a\u093e\u0907\u0928\u0940\u0938 \u092c\u0928\u093e\u0924\u093e",
    "\u091a\u093e\u0907\u0928\u0940\u091c \u092c\u0928\u093e\u0924\u093e", "\u091a\u093e\u0907\u0928\u0940\u091c\u093c \u0915\u0941\u0915",
  ]],
  ["Dishwasher", ["pot wash", "utensil wash", "बर्तन धोना", "बर्तन धोता", "प्लेट धोना"]],
  ["Kitchen Cleaner", ["kitchen cleaning", "floor cleaning", "किचन सफाई", "रसोई सफाई"]],
  ["Kitchen Helper", ["kitchen helper", "help the chef", "किचन हेल्पर", "शेफ की मदद"]],
  ["Tandoor Chef", ["tandoor", "तंदूर", "रोटी बनाना", "रोटी बनाता", "रोटी बनाता हूं", "नान बनाना"]],
  ["Cook", ["cooking", "cook food", "खाना बनाना", "रसोइया", "बावर्ची"]],
  ["Packing Staff", ["food packing", "पैकिंग", "खाना पैक"]],
  ["Waiter", ["table service", "guest service", "वेटर", "खाना परोसना"]],
  ["Steward", ["steward", "service staff", "स्टेवर्ड", "टेबल लगाना"]],
  ["Bakery Chef", ["cake making", "bread making", "bakery work", "केक बनाना", "ब्रेड बनाना", "बेकरी"]],
  ["Vegetable Cutter", ["vegetable cutting", "सब्जी काटना"]],
  ["Store Keeper", ["stock management", "store work", "स्टॉक संभालना", "सामान का हिसाब"]],
  ["Housekeeping Staff", ["room cleaning", "hotel room cleaning", "housekeeping", "कमरे की सफाई", "हाउसकीपिंग"]],
  ["Barista", ["coffee making", "coffee machine", "कॉफी बनाना"]],
  ["Bartender", ["bar work", "making drinks", "बार का काम"]],
  ["Momos Maker", ["momos maker", "momo maker", "मोमोज बनाना", "मोमोज़ बनाना", "मोमो बनाना"]],
  ["Chinese Fast Food Cook", ["chinese fast food", "chinese cook", "chowmein", "manchurian", "चाइनीज फास्ट फूड", "चाइनीज़ कुक"]],
  ["Chowmein Maker", ["chow mein", "noodles", "चाउमीन बनाना", "नूडल्स बनाना"]],
  ["Chaat Maker", ["chaat", "golgappe", "चाट बनाना", "चाट बनाता", "चाट और गोलगप्पे", "चाट वाला"]],
  ["Pani Puri Maker", ["pani puri", "golgappa", "gol gappe", "पानी पूरी", "गोलगप्पे"]],
  ["Dosa Maker", ["dosa", "dosa maker", "डोसा बनाना", "डोसा मास्टर"]],
  ["South Indian Cook", ["south indian cook", "idli dosa", "sambar", "साउथ इंडियन कुक", "इडली डोसा"]],
  ["Paratha Maker", ["paratha maker", "पराठा बनाना"]],
  ["Roll Maker", ["roll maker", "kathi roll", "रोल बनाना", "काठी रोल"]],
  ["Shawarma Maker", ["shawarma maker", "शावरमा बनाना"]],
  ["Burger Maker", ["burger maker", "बर्गर बनाना"]],
  ["Sandwich Maker", ["sandwich maker", "सैंडविच बनाना"]],
  ["Pizza Maker", ["pizza maker", "पिज़्ज़ा बनाना"]],
  ["Tea Maker", ["tea maker", "चाय बनाना", "चाय वाला"]],
  ["Juice Maker", ["juice maker", "जूस बनाना", "जूस वाला"]],
  ["Street Food Cook", ["street food", "स्ट्रीट फूड", "ठेले पर खाना", "रेहड़ी"]],
  ["Food Cart Cook", ["food cart", "food van", "फूड कार्ट", "ठेला चलाता"]],
  ["Dhaba Cook", ["dhaba cook", "ढाबा कुक", "ढाबे में खाना"]],
  ["Sweet Maker", ["sweet maker", "मिठाई बनाना", "हलवाई"]],
];

const SKILL_ALIASES = [
  ["Kitchen Cleaning", [
    "\u0938\u092b\u093e\u0908", "\u0938\u093e\u092b \u0938\u092b\u093e\u0908",
    "\u0915\u093f\u091a\u0928 \u0915\u0940 \u0938\u092b\u093e\u0908",
    "\u0915\u093f\u091a\u0928 \u0938\u092b\u093e\u0908",
    "\u0930\u0938\u094b\u0908 \u0915\u0940 \u0938\u092b\u093e\u0908",
  ]],
  ["Dishwashing", [
    "\u092c\u0930\u094d\u0924\u0928", "\u0921\u093f\u0936\u0935\u0949\u0936\u093f\u0902\u0917",
    "\u092c\u0930\u094d\u0924\u0928 \u0927\u094b\u0924\u093e", "\u092c\u0930\u094d\u0924\u0928 \u0927\u094b\u0928\u093e",
    "\u092a\u094d\u0932\u0947\u091f \u0927\u094b\u0924\u093e",
  ]],
  ["Vegetable Cutting", [
    "\u0938\u092c\u094d\u091c\u0940 \u0915\u093e\u091f\u0924\u093e", "\u0938\u092c\u094d\u091c\u0940 \u0915\u093e\u091f\u0928\u093e",
  ]],
  ["Chinese Fast Food", [
    "chinese", "chowmein", "noodles", "manchurian",
    "\u091a\u093e\u0907\u0928\u0940\u0938", "\u091a\u093e\u0907\u0928\u0940\u091c", "\u091a\u093e\u0907\u0928\u0940\u091c\u093c",
  ]],
  ["Dishwashing", ["dish wash", "बर्तन", "प्लेट धोना"]],
  ["Kitchen Cleaning", ["kitchen cleaning", "किचन सफाई", "रसोई सफाई"]],
  ["Vegetable Cutting", ["vegetable cutting", "सब्जी काटना"]],
  ["Food Preparation", ["food preparation", "prep work", "खाना तैयार"]],
  ["Tandoor", ["tandoor", "तंदूर", "रोटी बनाना"]],
  ["Indian Cooking", ["indian cooking", "भारतीय खाना", "दाल सब्जी"]],
  ["Bakery", ["bakery", "cake", "bread", "बेकरी", "केक", "ब्रेड"]],
  ["Packing", ["packing", "पैकिंग", "खाना पैक"]],
  ["Guest Service", ["guest service", "customer service", "गेस्ट सर्विस", "खाना परोसना"]],
  ["Inventory", ["inventory", "stock", "स्टॉक", "सामान का हिसाब"]],
  ["Momos Making", ["momos", "momo", "मोमोज", "मोमो"]],
  ["Chinese Fast Food", ["chowmein", "noodles", "manchurian", "chinese fast food", "चाउमीन", "नूडल्स", "मंचूरियन"]],
  ["Chaat Preparation", ["chaat", "golgappa", "pani puri", "चाट", "गोलगप्पे", "पानी पूरी"]],
  ["Dosa Making", ["dosa", "idli", "sambar", "डोसा", "इडली", "सांभर"]],
  ["Tea Preparation", ["tea", "चाय"]],
  ["Juice Preparation", ["juice", "shake", "जूस", "शेक"]],
  ["Street Food Preparation", ["street food", "स्ट्रीट फूड", "ठेला", "रेहड़ी"]],
];

const CITY_ALIASES = [
  ["Delhi", ["delhi", "दिल्ली"]],
  ["Gurgaon", ["gurugram", "gurgaon", "गुरुग्राम", "गुड़गांव"]],
  ["Gurugram", ["gurugram", "gurgaon", "गुरुग्राम", "गुड़गांव"]],
  ["Noida", ["noida", "नोएडा"]],
  ["Mumbai", ["mumbai", "bombay", "मुंबई", "बम्बई"]],
  ["Bengaluru", ["bengaluru", "bangalore", "बेंगलुरु", "बैंगलोर"]],
  ["Bangalore", ["bengaluru", "bangalore", "बेंगलुरु", "बैंगलोर"]],
  ["Goa", ["goa", "गोवा"]],
  ["Pune", ["pune", "poona", "पुणे"]],
  ["Hyderabad", ["hyderabad", "हैदराबाद"]],
  ["Chennai", ["chennai", "madras", "चेन्नई"]],
  ["Kolkata", ["kolkata", "calcutta", "कोलकाता"]],
  ["Jaipur", ["jaipur", "जयपुर"]],
  ["Ahmedabad", ["ahmedabad", "अहमदाबाद"]],
  ["Lucknow", ["lucknow", "लखनऊ"]],
  ["Chandigarh", ["chandigarh", "चंडीगढ़"]],
  ["Dubai", ["dubai", "दुबई"]],
  ["Abu Dhabi", ["abu dhabi", "अबू धाबी"]],
  ["Doha", ["doha", "दोहा"]],
  ["Riyadh", ["riyadh", "रियाद"]],
];

const STATE_ALIASES = [
  ["Andaman and Nicobar Islands", ["andaman nicobar", "अंडमान निकोबार", "अंडमान और निकोबार द्वीपसमूह"]],
  ["Andhra Pradesh", ["andhra pradesh", "आंध्र प्रदेश"]], ["Arunachal Pradesh", ["arunachal pradesh", "अरुणाचल प्रदेश"]],
  ["Assam", ["assam", "असम"]], ["Bihar", ["bihar", "बिहार"]], ["Chandigarh", ["chandigarh", "चंडीगढ़"]],
  ["Chhattisgarh", ["chhattisgarh", "chattisgarh", "छत्तीसगढ़"]],
  ["Dadra and Nagar Haveli and Daman and Diu", ["dadra nagar haveli daman diu", "दादरा और नगर हवेली और दमन और दीव"]],
  ["Delhi", ["delhi", "dilli", "दिल्ली"]], ["Goa", ["goa", "गोवा"]], ["Gujarat", ["gujarat", "गुजरात"]],
  ["Haryana", ["haryana", "हरियाणा"]], ["Himachal Pradesh", ["himachal pradesh", "himachal", "हिमाचल प्रदेश"]],
  ["Jammu and Kashmir", ["jammu kashmir", "jammu and kashmir", "जम्मू और कश्मीर", "जम्मू कश्मीर"]],
  ["Jharkhand", ["jharkhand", "झारखंड"]], ["Karnataka", ["karnataka", "कर्नाटक"]], ["Kerala", ["kerala", "केरल"]],
  ["Ladakh", ["ladakh", "लद्दाख"]], ["Lakshadweep", ["lakshadweep", "लक्षद्वीप"]],
  ["Madhya Pradesh", ["madhya pradesh", "mp", "मध्य प्रदेश"]], ["Maharashtra", ["maharashtra", "महाराष्ट्र"]],
  ["Manipur", ["manipur", "मणिपुर"]], ["Meghalaya", ["meghalaya", "मेघालय"]], ["Mizoram", ["mizoram", "मिजोरम"]],
  ["Nagaland", ["nagaland", "नागालैंड"]], ["Odisha", ["odisha", "orissa", "ओडिशा", "उड़ीसा"]],
  ["Puducherry", ["puducherry", "pondicherry", "पुडुचेरी", "पांडिचेरी"]], ["Punjab", ["punjab", "panjab", "पंजाब"]],
  ["Rajasthan", ["rajasthan", "राजस्थान"]], ["Sikkim", ["sikkim", "सिक्किम"]],
  ["Tamil Nadu", ["tamil nadu", "tamilnadu", "तमिलनाडु", "तमिल नाडु"]], ["Telangana", ["telangana", "तेलंगाना"]],
  ["Tripura", ["tripura", "त्रिपुरा"]], ["Uttar Pradesh", ["uttar pradesh", "up", "उत्तर प्रदेश", "यूपी"]],
  ["Uttarakhand", ["uttarakhand", "उत्तराखंड"]], ["West Bengal", ["west bengal", "पश्चिम बंगाल"]],
];

const DEVANAGARI_ROMAN = {
  "अ": "a", "आ": "aa", "इ": "i", "ई": "ii", "उ": "u", "ऊ": "uu", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
  "क": "ka", "ख": "kha", "ग": "ga", "घ": "gha", "च": "cha", "छ": "chha", "ज": "ja", "झ": "jha",
  "ट": "ta", "ठ": "tha", "ड": "da", "ढ": "dha", "त": "ta", "थ": "tha", "द": "da", "ध": "dha", "न": "na",
  "प": "pa", "फ": "pha", "ब": "ba", "भ": "bha", "म": "ma", "य": "ya", "र": "ra", "ल": "la", "व": "va",
  "श": "sha", "ष": "sha", "स": "sa", "ह": "ha", "ड़": "da", "ढ़": "dha", "क्ष": "ksha", "ज्ञ": "gya",
};
const DEVANAGARI_MATRAS = { "ा": "aa", "ि": "i", "ी": "ii", "ु": "u", "ू": "uu", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ृ": "ri" };

const romanizeDevanagari = (value = "") => {
  let output = "";
  for (const char of String(value)) {
    if (DEVANAGARI_ROMAN[char]) output += DEVANAGARI_ROMAN[char];
    else if (DEVANAGARI_MATRAS[char]) output = output.replace(/a$/, "") + DEVANAGARI_MATRAS[char];
    else if (char === "्") output = output.replace(/a$/, "");
    else if (char === "ं" || char === "ँ") output += "n";
    else output += char;
  }
  return output;
};

const phoneticLocationKey = (value = "") => romanizeDevanagari(clean(value))
  .replace(/aa|ii|ee|oo|uu/g, (sound) => ({ aa: "a", ii: "i", ee: "i", oo: "u", uu: "u" })[sound])
  .replace(/iya/g, "ia")
  .replace(/ph/g, "f")
  .replace(/v/g, "w")
  .replace(/[^a-z0-9]/g, "")
  .replace(/a$/g, "");

const findPhoneticLocation = (text, options = []) => {
  if (!/[\u0900-\u097F]/u.test(text)) return null;
  const transcriptKey = phoneticLocationKey(text);
  const exactPhonetic = options.find((option) => {
    const optionKey = phoneticLocationKey(option);
    return optionKey.length >= 4 && transcriptKey.includes(optionKey);
  });
  if (exactPhonetic) return exactPhonetic;
  const transcriptConsonants = transcriptKey.replace(/[aeiou]/g, "");
  return options.find((option) => {
    const optionConsonants = phoneticLocationKey(option).replace(/[aeiou]/g, "");
    return optionConsonants.length >= 4 && transcriptConsonants.includes(optionConsonants);
  }) || null;
};

const NUMBER_WORDS = new Map([
  ["one", 1], ["एक", 1],
  ["two", 2], ["दो", 2],
  ["three", 3], ["तीन", 3],
  ["four", 4], ["चार", 4],
  ["five", 5], ["पांच", 5],
  ["six", 6], ["छह", 6],
  ["seven", 7], ["सात", 7],
  ["eight", 8], ["आठ", 8],
  ["nine", 9], ["नौ", 9],
  ["ten", 10], ["दस", 10],
]);

const findCanonicalOption = (text, options = []) => {
  const exact = options.find((option) => containsPhrase(text, option));
  if (exact) return exact;

  let best = null;
  let bestScore = 0;
  const inputTokens = new Set(text.split(" ").filter((token) => token.length > 2));
  for (const option of options) {
    const optionTokens = clean(option).split(" ").filter((token) => token.length > 2);
    if (!optionTokens.length) continue;
    const overlap = optionTokens.filter((token) => inputTokens.has(token)).length;
    const score = overlap / optionTokens.length;
    if (score > bestScore) {
      best = option;
      bestScore = score;
    }
  }
  return bestScore >= 0.75 ? best : null;
};

const findAlias = (text, aliases, availableOptions = []) => {
  for (const [canonical, phrases] of aliases) {
    if (
      phrases.some((phrase) => containsStemmedPhrase(text, phrase)) &&
      (!availableOptions.length ||
        availableOptions.some((option) => clean(option) === clean(canonical)))
    ) {
      return canonical;
    }
  }
  return null;
};

const extractExperience = (text) => {
  if (["fresher", "new candidate", "फ्रेशर", "नया हूँ"].some((phrase) => containsPhrase(text, phrase))) {
    return "Fresher";
  }
  const digitMatch = text.match(/(\d{1,2})\s*(?:year|years|साल|वर्ष)/u);
  if (digitMatch) return `${Math.min(Number(digitMatch[1]), 100)} Years`;
  for (const [word, value] of NUMBER_WORDS) {
    if (containsPhrase(text, `${word} year`) || containsPhrase(text, `${word} साल`)) {
      return `${value} Years`;
    }
  }
  return undefined;
};

const SALARY_NUMBER_WORDS = new Map([
  ["fifteen", 15], ["पंद्रह", 15],
  ["twenty", 20], ["बीस", 20],
  ["twenty five", 25], ["पच्चीस", 25],
  ["thirty", 30], ["तीस", 30],
  ["thirty five", 35], ["पैंतीस", 35],
  ["forty", 40], ["चालीस", 40],
  ["fifty", 50], ["पचास", 50],
  ["sixty", 60], ["साठ", 60],
  ["seventy", 70], ["सत्तर", 70],
  ["eighty", 80], ["अस्सी", 80],
  ["ninety", 90], ["नब्बे", 90],
]);

const replaceSalaryNumberWords = (text) => {
  let normalized = ` ${text} `;
  for (const [word, value] of [...SALARY_NUMBER_WORDS].sort((a, b) => b[0].length - a[0].length)) {
    normalized = normalized.split(` ${word} `).join(` ${value} `);
  }
  return normalized.trim();
};

const extractSalary = (text) => {
  const normalizedText = replaceSalaryNumberWords(text);
  const matches = [...normalizedText.matchAll(/(\d+(?:\.\d+)?)\s*(thousand|हजार|lpa|लाख)?/gu)];
  if (!matches.length) return undefined;
  const hasThousandContext = matches.some((match) => ["thousand", "हजार"].includes(match[2] || ""));
  const hasFullAmount = matches.some((match) => Number(match[1]) >= 5000);
  const amounts = matches.map((match) => {
    let amount = Number(match[1]);
    const unit = match[2] || "";
    if (["thousand", "हजार"].includes(unit)) amount *= 1000;
    else if (["lpa", "लाख"].includes(unit)) amount *= 100000;
    else if (matches.length >= 2 && amount >= 5 && amount < 1000 && (hasThousandContext || hasFullAmount)) amount *= 1000;
    return amount;
  }).filter((amount) => amount >= 5000 && amount <= 12000000);
  if (!amounts.length) return undefined;
  const yearly = matches.some((match) => ["lpa", "लाख"].includes(match[2] || "")) || /year|annual|साल/u.test(text);
  const minimum = amounts[0];
  const maximum = amounts.length > 1 ? amounts[1] : yearly ? minimum * 1.15 : minimum + 5000;
  return {
    expectedSalaryMin: String(Math.round(Math.min(minimum, maximum))),
    expectedSalaryMax: String(Math.round(Math.max(minimum, maximum))),
    salaryPeriod: yearly ? "yearly" : "monthly",
  };
};

const unique = (items) => [...new Set(items.filter(Boolean))];

const TASK_ROLE_RULES = [
  {
    role: "Vegetable Cutter",
    skills: ["Vegetable Cutting", "Food Preparation"],
    phrases: [
      "cut vegetables", "vegetable cutting", "सब्जी काटना", "सब्जी काटने वाला",
      "मूली काटना", "मूली काटने वाला", "आलू काटना", "आलू काटने वाला",
      "प्याज काटना", "प्याज़ काटना", "टमाटर काटना", "गाजर काटना", "गोभी काटना",
    ],
  },
  {
    role: "Poultry Cutter",
    skills: ["Meat Cutting", "Poultry Preparation"],
    phrases: [
      "cut chicken", "chicken cutting", "poultry cutting",
      "मुर्गी काटना", "मुर्गी काटने वाला", "मुर्गा काटना", "चिकन काटना",
      "चिकन काटने वाला", "मूजी काटने वाला", "मुजी काटने वाला",
    ],
  },
  {
    role: "Meat Cutter",
    skills: ["Meat Cutting"],
    phrases: [
      "cut meat", "meat cutting", "butcher work",
      "मीट काटना", "मीट काटने वाला", "मांस काटना", "गोश्त काटना", "कसाई का काम",
    ],
  },
  {
    role: "Fish Cutter",
    skills: ["Fish Cutting", "Seafood Preparation"],
    phrases: [
      "cut fish", "fish cutting", "मछली काटना", "मछली काटने वाला",
      "फिश काटना",
    ],
  },
  {
    role: "Dishwasher",
    skills: ["Dishwashing"],
    phrases: [
      "wash utensils", "washing plates", "बर्तन धोना", "बर्तन धोता",
    ],
  },
  {
    role: "Kitchen Cleaner",
    skills: ["Kitchen Cleaning", "Hygiene"],
    phrases: [
      "clean kitchen", "floor cleaning", "किचन की सफाई", "सफाई करता", "स्वच्छता", "साफसफाई",
    ],
  },
  {
    role: "Kitchen Helper",
    skills: ["Food Preparation", "Vegetable Cutting"],
    phrases: [
      "help the chef", "kitchen help", "शेफ की मदद", "सब्जी काटना",
    ],
  },
  {
    role: "Cook",
    skills: ["Food Preparation", "Indian Cooking"],
    phrases: [
      "cook food", "make food", "खाना बनाना", "खाना बनाता",
    ],
  },
  {
    role: "Waiter",
    skills: ["Guest Service"],
    phrases: [
      "serve food", "serve customers", "खाना परोसना", "ग्राहक को खाना",
    ],
  },
  {
    role: "Food Packing Staff",
    skills: ["Packing"],
    phrases: [
      "pack food", "food packing", "खाना पैक",
    ],
  },
];

const RELATED_ROLE_OPTIONS = {
  "Poultry Cutter": ["Poultry Cutter", "Meat Cutter", "Butcher", "Assistant Butcher"],
  "Meat Cutter": ["Meat Cutter", "Butcher", "Assistant Butcher", "Poultry Cutter"],
  "Fish Cutter": ["Fish Cutter", "Fish Cleaner", "Seafood Prep Staff", "Butcher"],
  "Vegetable Cutter": ["Vegetable Cutter", "Prep Cook", "Food Prep Assistant", "Kitchen Helper"],
};

const optionForRole = (role, roleOptions = []) => {
  const relatedOptions = RELATED_ROLE_OPTIONS[role] || [role];
  return relatedOptions
    .map((relatedRole) => roleOptions.find((option) => clean(option) === clean(relatedRole)))
    .find(Boolean) || role;
};

export function suggestCandidateRoles({ transcript, roleOptions = [] }) {
  const text = clean(transcript);
  if (!text) return [];

  const scores = new Map();
  const add = (role, score, matchedTasks = [], skills = []) => {
    const canonical = optionForRole(role, roleOptions);
    if (roleOptions.length && !roleOptions.some((option) => clean(option) === clean(canonical))) return;
    const current = scores.get(canonical) || { role: canonical, score: 0, matchedTasks: [], skills: [] };
    current.score += score;
    current.matchedTasks = unique([...current.matchedTasks, ...matchedTasks]);
    current.skills = unique([...current.skills, ...skills]);
    scores.set(canonical, current);
  };

  for (const option of roleOptions) {
    if (containsPhrase(text, option)) add(option, 5, [option]);
  }
  for (const [role, phrases] of ROLE_ALIASES) {
    const matches = phrases.filter((phrase) => containsStemmedPhrase(text, phrase));
    if (matches.length) add(role, 3 + Math.min(matches.length, 2), matches);
  }
  for (const rule of TASK_ROLE_RULES) {
    const matches = rule.phrases.filter((phrase) => containsStemmedPhrase(text, phrase));
    if (matches.length) add(rule.role, 4 + Math.min(matches.length, 2), matches, rule.skills);
  }

  return [...scores.values()]
    .sort((a, b) => b.score - a.score || a.role.localeCompare(b.role))
    .slice(0, 3)
    .map(({ role, matchedTasks, skills, score }) => ({
      role,
      matchedTasks,
      skills,
      confidence: Math.min(0.98, 0.58 + score * 0.06),
    }));
}

export function parseCandidateVoice({
  transcript,
  roleOptions = [],
  cityOptions = [],
  stateOptions = [],
  existingSkills = [],
}) {
  const text = clean(transcript);
  if (!text) return { patch: {}, confidence: 0, fields: [] };

  const aliasRole = findAlias(text, ROLE_ALIASES, roleOptions);
  const role = aliasRole || findCanonicalOption(text, roleOptions);
  const state = stateOptions.length ? (
    findAlias(text, STATE_ALIASES, stateOptions) ||
    findCanonicalOption(text, stateOptions) ||
    findPhoneticLocation(text, stateOptions)
  ) : null;
  const city = state ? null :
    findAlias(text, CITY_ALIASES, cityOptions) ||
    findCanonicalOption(text, cityOptions) ||
    findPhoneticLocation(text, cityOptions);
  const skills = unique([
    ...existingSkills,
    ...SKILL_ALIASES.filter(([, phrases]) =>
      phrases.some((phrase) => containsStemmedPhrase(text, phrase))
    ).map(([skill]) => skill),
  ]);
  const experience = extractExperience(text);
  const salary = extractSalary(text);
  const immediate = ["immediate", "start now", "कल से", "तुरंत", "अभी"].some((phrase) => containsPhrase(text, phrase));
  const willingToRelocate = ["relocate", "another city", "दूसरे शहर", "बाहर जा"].some((phrase) => containsPhrase(text, phrase));
  const openToLiveIn = ["live in", "accommodation", "रहने वाली नौकरी", "रहना मिलेगा"].some((phrase) => containsPhrase(text, phrase));
  const noResume = ["no resume", "no cv", "रिज्यूमे नहीं", "सीवी नहीं"].some((phrase) => containsPhrase(text, phrase));
  const hasResume = !noResume && ["have resume", "have cv", "रिज्यूमे है", "सीवी है"].some((phrase) => containsPhrase(text, phrase));

  const patch = {
    ...(role ? { preferredRole: role, currentRole: role } : {}),
    ...(city ? { preferredLocation: city, city } : {}),
    ...(!city && state ? { preferredLocation: state } : {}),
    ...(skills.length > existingSkills.length ? { skills } : {}),
    ...(experience ? { experience } : {}),
    ...(salary || {}),
    ...(immediate ? { noticePeriod: "Immediate" } : {}),
    ...(willingToRelocate ? { openToRelocate: true } : {}),
    ...(openToLiveIn ? { openToLiveIn: true } : {}),
  };

  const fields = Object.keys(patch);
  const confidence =
    fields.length === 0
      ? 0
      : Math.min(0.98, 0.62 + fields.length * 0.07 + (aliasRole ? 0.12 : 0));

  return {
    patch,
    confidence,
    fields,
    resumeIntent: noResume ? "none" : hasResume ? "upload" : null,
    locationType: city ? "city" : state ? "state" : null,
    originalTranscript: transcript,
  };
}

const YES_PHRASES = [
  "yes", "yeah", "correct", "right", "save",
  "हाँ", "हां", "सही",
];
const NO_PHRASES = [
  "no", "wrong", "change", "again",
  "नहीं", "नही", "गलत",
];

export function parseVoiceConfirmation(transcript = "") {
  const text = clean(transcript);
  if (!text) return null;
  if (YES_PHRASES.some((phrase) => containsPhrase(text, phrase))) return true;
  if (NO_PHRASES.some((phrase) => containsPhrase(text, phrase))) return false;
  return null;
}

export function parseCandidateVoiceField({
  field,
  transcript,
  roleOptions = [],
  cityOptions = [],
  stateOptions = [],
  existingSkills = [],
}) {
  if (field === "confirmation") {
    const confirmation = parseVoiceConfirmation(transcript);
    return {
      field,
      confirmation,
      confidence: confirmation === null ? 0 : 0.96,
      patch: {},
      originalTranscript: transcript,
    };
  }

  const parsed = parseCandidateVoice({
    transcript,
    roleOptions,
    cityOptions,
    stateOptions,
    existingSkills,
  });
  let patch = {};
  let suggestions = [];

  if (field === "role") {
    suggestions = suggestCandidateRoles({ transcript, roleOptions });
    const primary = suggestions[0];
    if (primary) {
      patch = {
        preferredRole: primary.role,
        currentRole: primary.role,
        skills: unique([...existingSkills, ...primary.skills]),
      };
    }
  } else if (field === "city" && parsed.patch.preferredLocation) {
    patch = {
      preferredLocation: parsed.patch.preferredLocation,
      ...(parsed.locationType === "city" ? { city: parsed.patch.preferredLocation } : {}),
    };
  } else if (field === "salary" && parsed.patch.expectedSalaryMin) {
    patch = {
      expectedSalaryMin: parsed.patch.expectedSalaryMin,
      expectedSalaryMax: parsed.patch.expectedSalaryMax,
      // The Easy Profile question explicitly asks for a monthly amount.
      salaryPeriod: "monthly",
    };
  } else if (field === "skills" && parsed.patch.skills?.length) {
    patch = { skills: parsed.patch.skills };
  } else if (field === "experience" && parsed.patch.experience) {
    patch = { experience: parsed.patch.experience };
  } else if (field === "joining" && parsed.patch.noticePeriod) {
    patch = { noticePeriod: parsed.patch.noticePeriod };
  } else if (field === "relocate") {
    const confirmation = parseVoiceConfirmation(transcript);
    if (confirmation !== null || parsed.patch.openToRelocate) {
      patch = { openToRelocate: parsed.patch.openToRelocate || confirmation === true };
    }
  } else if (field === "liveIn") {
    const confirmation = parseVoiceConfirmation(transcript);
    if (confirmation !== null || parsed.patch.openToLiveIn) {
      patch = { openToLiveIn: parsed.patch.openToLiveIn || confirmation === true };
    }
  } else if (field === "resume" && parsed.resumeIntent) {
    return {
      field,
      patch: {},
      resumeIntent: parsed.resumeIntent,
      confidence: 0.92,
      originalTranscript: transcript,
    };
  }

  const fields = Object.keys(patch);
  return {
    field,
    patch,
    suggestions,
    fields,
    confidence: fields.length ? suggestions[0]?.confidence || parsed.confidence || 0.75 : 0,
    originalTranscript: transcript,
  };
}

export function describeCandidateVoicePatch(patch = {}) {
  const descriptions = [];
  if (patch.preferredRole) descriptions.push(["Work", patch.preferredRole]);
  if (patch.preferredLocation) descriptions.push(["City", patch.preferredLocation]);
  if (patch.skills?.length) descriptions.push(["Skills", patch.skills.join(", ")]);
  if (patch.experience) descriptions.push(["Experience", patch.experience]);
  if (patch.expectedSalaryMin) {
    const suffix = patch.salaryPeriod === "yearly" ? " per year" : " per month";
    descriptions.push(["Expected salary", `₹${Number(patch.expectedSalaryMin).toLocaleString("en-IN")}${suffix}`]);
  }
  if (patch.noticePeriod) descriptions.push(["Joining", patch.noticePeriod]);
  if (patch.openToRelocate) descriptions.push(["Relocation", "Yes"]);
  if (patch.openToLiveIn) descriptions.push(["Live-in work", "Yes"]);
  return descriptions;
}
