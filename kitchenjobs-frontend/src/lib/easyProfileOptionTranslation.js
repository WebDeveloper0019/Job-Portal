import { translateOpportunityText } from "./opportunityTranslation.js";

const HINDI_EXACT = {
  "Kitchen Cleaning": "रसोई की सफाई", Dishwashing: "बर्तन धोना", "Pot Washing": "बड़े बर्तन धोना",
  "Utensil Washing": "बर्तन धोना", "Scullery Operations": "बर्तन सफाई का काम", Stewarding: "परिचारक का काम",
  "Garbage Handling": "कचरा संभालना", "Floor Cleaning": "फर्श की सफाई", "Surface Sanitization": "सतह की सफाई",
  "Vegetable Washing": "सब्ज़ी धोना", "Vegetable Cutting": "सब्ज़ी काटना", "Food Preparation": "खाना तैयार करना",
  "Kitchen Hygiene": "रसोई स्वच्छता", Tandoor: "तंदूर का काम", "Indian Cuisine": "भारतीय खाना",
  Continental: "कॉन्टिनेंटल खाना", Bakery: "बेकरी का काम", "Food Packing": "खाना पैक करना", Packing: "पैकिंग",
  "Order Dispatch": "ऑर्डर भेजना", Inventory: "स्टॉक संभालना", "Store Management": "भंडार संभालना",
  "Guest Service": "ग्राहक सेवा", "Food Safety": "खाद्य सुरक्षा", FSSAI: "खाद्य सुरक्षा प्रमाणन",
  "Vegetable Cutter": "सब्ज़ी काटने वाला", Butcher: "कसाई / मांस काटने वाला", "Meat Cutter": "मांस काटने वाला",
  "Poultry Cutter": "मुर्गी काटने वाला", "Fish Cutter": "मछली काटने वाला", Fresher: "फ्रेशर",
  "Kitchen Helper": "रसोई मददगार", "Kitchen Assistant": "रसोई सहायक कर्मचारी",
  "Kitchen Porter": "रसोई सामान वाहक", "Kitchen Attendant": "रसोई परिचारक कर्मचारी", "Kitchen Steward": "रसोई परिचारक",
  "Meal Assembly Worker": "भोजन संयोजन कर्मी", "Food Assembly Staff": "खाद्य संयोजन कर्मचारी",
  "Kitchen Store Helper": "रसोई भंडार मददगार", "Kitchen Store Assistant": "रसोई भंडार सहायक",
  "Scullery Worker": "बर्तन सफाई कर्मी", "Scullery Staff": "बर्तन सफाई कर्मचारी",
  "Culinary Trainee": "पाक-कला प्रशिक्षणार्थी", "Culinary Intern": "पाक-कला इंटर्न", "Culinary Apprentice": "पाक-कला प्रशिक्षु",
  "Commissary Cook": "केंद्रीय उत्पादन रसोइया", "Central Kitchen Cook": "केंद्रीय रसोई रसोइया",
  "Head Chef": "मुख्य शेफ", "Executive Chef": "कार्यकारी मुख्य शेफ",
  "Bakery Helper": "बेकरी मददगार", "Bakery Assistant": "बेकरी सहायक",
  "Food Safety Officer": "खाद्य सुरक्षा अधिकारी", "Food Safety Executive": "खाद्य सुरक्षा कार्यकारी",
  "Culinary Trainer": "पाक-कला प्रशिक्षक", "Culinary Instructor": "पाक-कला अनुदेशक",
  Immediate: "तुरंत", "Less than 1 Year": "1 साल से कम",
  Delhi: "दिल्ली", Gurgaon: "गुरुग्राम", Gurugram: "गुरुग्राम", Noida: "नोएडा", Mumbai: "मुंबई",
  Bengaluru: "बेंगलुरु", Bangalore: "बेंगलुरु", Goa: "गोवा", Pune: "पुणे", Hyderabad: "हैदराबाद",
  Chennai: "चेन्नई", Kolkata: "कोलकाता", Jaipur: "जयपुर", Ahmedabad: "अहमदाबाद", Lucknow: "लखनऊ",
  Chandigarh: "चंडीगढ़", Dubai: "दुबई", "Abu Dhabi": "अबू धाबी", Sharjah: "शारजाह", Ajman: "अजमान",
  "Ras Al Khaimah": "रास अल खैमाह", Doha: "दोहा", "Al Wakrah": "अल वकराह", "Al Rayyan": "अल रय्यान",
  Riyadh: "रियाद", Jeddah: "जेद्दा", Dammam: "दम्माम", Mecca: "मक्का", Medina: "मदीना",
  "Kuwait City": "कुवैत शहर", Hawally: "हवाली", Salmiya: "सलमिया", Muscat: "मस्कट", Salalah: "सलालाह",
  Sohar: "सोहार", Manama: "मनामा", Riffa: "रिफा", Muharraq: "मुहर्रक",
};

const HINGLISH_EXACT = {
  "Kitchen Cleaning": "Kitchen safai", Dishwashing: "Bartan dhona", "Pot Washing": "Bade bartan dhona",
  "Utensil Washing": "Bartan dhona", "Vegetable Washing": "Sabzi dhona", "Vegetable Cutting": "Sabzi kaatna",
  "Food Preparation": "Khana taiyar karna", "Kitchen Hygiene": "Kitchen safai", Tandoor: "Tandoor ka kaam",
  "Indian Cuisine": "Indian khana", "Food Packing": "Khana pack karna", Packing: "Packing ka kaam",
  Inventory: "Stock sambhalna", "Store Management": "Store sambhalna", "Guest Service": "Guest ki service",
  "Food Safety": "Khana safety ka kaam", Fresher: "Naya candidate", Immediate: "Turant",
  "Less than 1 Year": "1 saal se kam", Cook: "Rasoiya", Waiter: "Service staff", Dishwasher: "Bartan dhone wala",
  "Kitchen Cleaner": "Kitchen safai staff", "Kitchen Helper": "Kitchen madadgar", "Vegetable Cutter": "Sabzi kaatne wala",
  Butcher: "Meat kaatne wala", "Meat Cutter": "Meat kaatne wala", "Poultry Cutter": "Chicken kaatne wala",
  "Fish Cutter": "Machhli kaatne wala",
  "Culinary Trainee": "Pak-kala trainee", "Culinary Apprentice": "Pak-kala apprentice",
  "Kitchen Cleaning Supervisor": "Kitchen safai supervisor", "Kitchen Hygiene Supervisor": "Kitchen hygiene supervisor",
};

const HINDI_ROLE_TERMS = new Map([
  ["kitchen", "रसोई"], ["food", "खाद्य"], ["culinary", "पाक-कला"], ["cuisine", "व्यंजन"],
  ["chef", "शेफ"], ["cook", "रसोइया"], ["maker", "बनाने वाला"], ["baker", "बेकर"], ["bakery", "बेकरी"],
  ["worker", "कर्मचारी"], ["staff", "कर्मचारी"], ["assistant", "सहायक"], ["helper", "सहायक"],
  ["manager", "प्रबंधक"], ["supervisor", "पर्यवेक्षक"], ["executive", "कार्यकारी"], ["officer", "अधिकारी"],
  ["technician", "तकनीशियन"], ["operator", "ऑपरेटर"], ["coordinator", "समन्वयक"], ["controller", "नियंत्रक"],
  ["planner", "योजनाकार"], ["analyst", "विश्लेषक"], ["leader", "प्रमुख"], ["captain", "कप्तान"],
  ["trainee", "प्रशिक्षु"], ["intern", "प्रशिक्षु"], ["apprentice", "प्रशिक्षु"], ["training", "प्रशिक्षण"],
  ["senior", "वरिष्ठ"], ["junior", "कनिष्ठ"], ["chief", "मुख्य"], ["master", "विशेषज्ञ"],
  ["production", "उत्पादन"], ["preparation", "तैयारी"], ["prep", "तैयारी"], ["operations", "संचालन"],
  ["service", "सेवा"], ["quality", "गुणवत्ता"], ["safety", "सुरक्षा"], ["hygiene", "स्वच्छता"],
  ["sanitation", "स्वच्छता"], ["cleaning", "सफाई"], ["cleaner", "सफाई कर्मचारी"], ["washer", "धोने वाला"],
  ["waste", "अपशिष्ट"], ["garbage", "कचरा"], ["sorting", "छंटाई"], ["organic", "जैविक"],
  ["handler", "संभालने वाला"], ["porter", "वाहक"], ["attendant", "परिचारक"], ["steward", "परिचारक"],
  ["stewarding", "परिचारक सेवा"], ["utility", "सहायक सेवा"], ["crew", "दल"], ["member", "सदस्य"],
  ["store", "भंडार"], ["inventory", "माल-सूची"], ["storage", "भंडारण"], ["receiving", "माल प्राप्ति"],
  ["purchase", "खरीद"], ["purchasing", "खरीद"], ["procurement", "क्रय"], ["buyer", "खरीदार"], ["cost", "लागत"],
  ["packing", "पैकिंग"], ["assembly", "संयोजन"], ["dispatch", "भेजने का काम"], ["dispatcher", "प्रेषक"],
  ["equipment", "उपकरण"], ["cold", "शीत"], ["central", "केंद्रीय"], ["industrial", "औद्योगिक"],
  ["institutional", "संस्थागत"], ["corporate", "कॉर्पोरेट"], ["cloud", "क्लाउड"], ["canteen", "कैंटीन"],
  ["catering", "कैटरिंग"], ["banquet", "भोज"], ["restaurant", "रेस्तरां"], ["hotel", "होटल"],
  ["fish", "मछली"], ["seafood", "समुद्री भोजन"], ["meat", "मांस"], ["poultry", "मुर्गी"],
  ["butcher", "कसाई"], ["butchery", "मांस काटने का काम"], ["cutter", "काटने वाला"], ["vegetable", "सब्ज़ी"],
  ["pastry", "पेस्ट्री"], ["dessert", "मिठाई"], ["cake", "केक"], ["chocolate", "चॉकलेट"],
  ["beverage", "पेय"], ["tea", "चाय"], ["juice", "जूस"], ["diet", "आहार"], ["dietary", "आहार संबंधी"],
  ["dietitian", "आहार विशेषज्ञ"], ["nutritionist", "पोषण विशेषज्ञ"], ["menu", "मेन्यू"], ["recipe", "व्यंजन विधि"],
  ["indian", "भारतीय"], ["south", "दक्षिण"], ["north", "उत्तर"], ["asian", "एशियाई"],
  ["african", "अफ्रीकी"], ["american", "अमेरिकी"], ["european", "यूरोपीय"], ["chinese", "चीनी"],
  ["line", "लाइन"], ["station", "स्टेशन"], ["shift", "पाली"], ["counter", "काउंटर"],
  ["room", "कक्ष"], ["camp", "शिविर"], ["meal", "भोजन"], ["raw", "कच्चा"],
  ["grease", "ग्रीस"], ["trap", "ट्रैप"], ["hood", "हुड"], ["duct", "डक्ट"],
  ["team", "टीम"], ["trainer", "प्रशिक्षक"], ["instructor", "प्रशिक्षक"], ["artist", "कलाकार"],
  ["and", "और"], ["of", "का"], ["de", "डी"], ["partie", "पार्टी"], ["commis", "सहायक"], ["sous", "सहायक मुख्य"],
]);

const HINGLISH_ROLE_TERMS = new Map([
  ["kitchen", "Kitchen"], ["food", "Khana"], ["culinary", "Pak-kala"], ["cuisine", "Khana"],
  ["worker", "karmchari"], ["staff", "staff"], ["assistant", "sahayak"], ["helper", "madadgar"],
  ["manager", "manager"], ["supervisor", "supervisor"], ["technician", "technician"], ["operator", "operator"],
  ["trainee", "training candidate"], ["intern", "intern"], ["apprentice", "training candidate"],
  ["preparation", "taiyari"], ["prep", "taiyari"], ["operations", "kaam"], ["service", "service"],
  ["quality", "quality"], ["safety", "suraksha"], ["hygiene", "safai"], ["sanitation", "safai"],
  ["cleaning", "safai"], ["cleaner", "safai karmchari"], ["washer", "dhone wala"],
  ["waste", "kachra"], ["garbage", "kachra"], ["sorting", "chhantai"], ["organic", "jaivik"],
  ["handler", "sambhalne wala"], ["porter", "samaan uthane wala"], ["attendant", "seva karmchari"],
  ["store", "store"], ["inventory", "stock"], ["packing", "packing"], ["assembly", "jodne ka kaam"],
  ["fish", "machhli"], ["seafood", "seafood"], ["meat", "meat"], ["poultry", "chicken"],
  ["butcher", "kasai"], ["cutter", "kaatne wala"], ["vegetable", "sabzi"],
]);

const HINDI_LETTER_NAMES = {
  a: "ए", b: "बी", c: "सी", d: "डी", e: "ई", f: "एफ", g: "जी", h: "एच", i: "आई",
  j: "जे", k: "के", l: "एल", m: "एम", n: "एन", o: "ओ", p: "पी", q: "क्यू", r: "आर",
  s: "एस", t: "टी", u: "यू", v: "वी", w: "डब्ल्यू", x: "एक्स", y: "वाई", z: "ज़ेड",
};

const translateRoleTitle = (raw, language) => {
  const ascii = String(raw || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  const tokens = ascii.match(/[A-Za-z]+|\d+|&|[^A-Za-z\d\s]+/g) || [];
  const translated = tokens.map((token) => {
    if (/^\d+$/.test(token)) return token;
    if (token === "&") return language === "hi" ? "और" : "aur";
    if (!/^[A-Za-z]+$/.test(token)) return token;
    const key = token.toLowerCase();
    if (language === "hi") {
      return HINDI_ROLE_TERMS.get(key) || [...key].map((letter) => HINDI_LETTER_NAMES[letter]).join(" ");
    }
    return HINGLISH_ROLE_TERMS.get(key) || token;
  }).join(" ").replace(/\s+([/-])/g, "$1").replace(/([/-])\s+/g, "$1").replace(/\s+/g, " ").trim();
  return language === "hinglish" && translated.toLowerCase() === String(raw).trim().toLowerCase()
    ? `${translated} ka role`
    : translated;
};

export function translateEasyProfileOption(value, language) {
  const raw = String(value || "");
  if (!raw || language === "en") return raw;
  if (language === "hi") {
    if (HINDI_EXACT[raw]) return HINDI_EXACT[raw];
    if (/^(\d+(?:\.\d+)?)\+?\s+Years?$/i.test(raw)) return raw.replace(/(\d+(?:\.\d+)?)\+?\s+Years?/i, (_, years) => `${years}${raw.includes("+") ? "+" : ""} साल`);
    if (/^(\d+)\s+days?$/i.test(raw)) return raw.replace(/days?/i, "दिन");
    const sharedTranslation = translateOpportunityText(raw, "hi");
    return /[A-Za-z]/.test(sharedTranslation) ? translateRoleTitle(raw, "hi") : sharedTranslation;
  }
  if (HINGLISH_EXACT[raw]) return HINGLISH_EXACT[raw];
  if (/^(\d+(?:\.\d+)?)\+?\s+Years?$/i.test(raw)) return raw.replace(/Years?/i, "saal");
  if (/^(\d+)\s+days?$/i.test(raw)) return raw.replace(/days?/i, "din");
  if (HINDI_EXACT[raw] && /^[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*$/.test(raw)) return `${raw} shehar`;
  return translateRoleTitle(raw, "hinglish");
}

export function bilingualEasyProfileOptionLabel(value, language) {
  const english = String(value || "");
  if (!english || language === "en") return english;
  const translated = translateEasyProfileOption(english, language);
  return translated === english ? english : `${english} — ${translated}`;
}
