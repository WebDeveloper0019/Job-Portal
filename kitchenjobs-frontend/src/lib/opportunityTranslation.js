const HINDI_ROLE_NAMES = new Map([
  ["executive chef", "मुख्य शेफ"],
  ["head chef", "मुख्य शेफ"],
  ["sous chef", "सहायक मुख्य शेफ"],
  ["commis chef", "सहायक शेफ"],
  ["chef de partie", "विभागीय शेफ"],
  ["kitchen helper", "रसोई सहायक"],
  ["kitchen steward", "रसोई परिचारक"],
  ["kitchen cleaner", "रसोई सफाई कर्मचारी"],
  ["dishwasher", "बर्तन धोने वाला"],
  ["utility staff", "सहायक कर्मचारी"],
  ["food prep assistant", "भोजन तैयारी सहायक"],
  ["cook", "रसोइया"],
  ["chef", "शेफ"],
  ["baker", "बेकर"],
  ["bakery", "बेकरी"],
  ["cleaner", "सफाई कर्मचारी"],
  ["supervisor", "पर्यवेक्षक"],
  ["manager", "प्रबंधक"],
  ["barista", "कॉफी बनाने वाला"],
  ["bartender", "पेय बनाने वाला"],
  ["waiter", "सेवा कर्मचारी"],
  ["packing staff", "पैकिंग कर्मचारी"],
  ["production worker", "उत्पादन कर्मचारी"],
]);

const HINDI_LABELS = new Map([
  ["full time", "पूर्णकालिक"],
  ["part time", "अंशकालिक"],
  ["contract", "अनुबंध"],
  ["temporary", "अस्थायी"],
  ["freelance", "स्वतंत्र कार्य"],
  ["internship", "इंटर्नशिप"],
  ["any experience", "कोई भी अनुभव"],
  ["fresher", "नया उम्मीदवार"],
  ["not disclosed", "उल्लेख नहीं किया गया"],
  ["immediate", "तुरंत"],
  ["job seeker", "नौकरी खोजने वाला"], ["candidate", "उम्मीदवार"],
  ["new delhi", "नई दिल्ली"], ["delhi", "दिल्ली"], ["gurgaon", "गुरुग्राम"],
  ["noida", "नोएडा"], ["mumbai", "मुंबई"], ["bengaluru", "बेंगलुरु"],
  ["goa", "गोवा"], ["pune", "पुणे"], ["hyderabad", "हैदराबाद"],
  ["chennai", "चेन्नई"], ["kolkata", "कोलकाता"],
  ["kitchen operations", "किचन संचालन"], ["bakery & pastry", "बेकरी और पेस्ट्री"],
  ["f&b service", "खाद्य और पेय सेवा"], ["housekeeping", "सफाई व्यवस्था"],
  ["front office", "फ्रंट ऑफिस"], ["restaurant management", "रेस्तरां प्रबंधन"],
  ["hotel operations", "होटल संचालन"],
  ["any time", "किसी भी समय"], ["last 24 hours", "पिछले 24 घंटे"],
  ["last 3 days", "पिछले 3 दिन"], ["last 7 days", "पिछले 7 दिन"],
  ["last 30 days", "पिछले 30 दिन"],
  ["urgent hiring", "तत्काल भर्ती"], ["urgent", "तत्काल"],
  ["immediate joining", "तुरंत नियुक्ति"], ["hotel", "होटल"],
  ["hospitality", "आतिथ्य"], ["hospitality company", "आतिथ्य कंपनी"],
  ["restaurant", "रेस्तरां"], ["fine dining", "उच्च स्तरीय भोजन सेवा"],
  ["professional chefs", "पेशेवर शेफ"], ["cooks & food makers", "रसोइए और भोजन निर्माता"],
  ["bakery & sweets", "बेकरी और मिठाई"], ["prep & packing", "तैयारी और पैकिंग"],
  ["production kitchens", "उत्पादन किचन"], ["helpers & cleaning", "सहायक और सफाई"],
  ["chef & commis training", "शेफ और सहायक शेफ प्रशिक्षण"], ["cook training", "रसोइया प्रशिक्षण"],
  ["cuisine skill training", "व्यंजन कौशल प्रशिक्षण"], ["bakery & pastry training", "बेकरी और पेस्ट्री प्रशिक्षण"],
  ["production kitchen training", "उत्पादन किचन प्रशिक्षण"], ["kitchen operations training", "किचन संचालन प्रशिक्षण"],
  ["helper & entry training", "सहायक और शुरुआती प्रशिक्षण"],
  ["kitchen internships", "किचन इंटर्नशिप"], ["hotel internships", "होटल इंटर्नशिप"],
  ["bakery internships", "बेकरी इंटर्नशिप"], ["f&b internships", "खाद्य एवं पेय इंटर्नशिप"],
  ["certificate", "प्रमाणपत्र"], ["flexible duration", "लचीली अवधि"],
  ["prep cook", "तैयारी रसोइया"], ["roti maker", "रोटी बनाने वाला"], ["biryani cook", "बिरयानी रसोइया"],
  ["momos maker", "मोमोज बनाने वाला"], ["dosa maker", "डोसा बनाने वाला"],
  ["food safety executive", "खाद्य सुरक्षा अधिकारी"], ["stewarding supervisor", "परिचारक पर्यवेक्षक"],
  ["kitchen captain", "रसोई कप्तान"], ["bakery helper", "बेकरी सहायक"], ["halwai", "हलवाई"],
  ["cake decorator", "केक सजाने वाला"], ["sweet maker", "मिठाई बनाने वाला"],
  ["kitchen porter", "रसोई परिचारक"], ["meal packing staff", "भोजन पैकिंग कर्मचारी"],
  ["food assembly staff", "भोजन संयोजन कर्मचारी"], ["bulk cook", "थोक भोजन रसोइया"],
  ["canteen cook", "कैंटीन रसोइया"], ["cloud kitchen cook", "क्लाउड किचन रसोइया"],
  ["catering cook", "कैटरिंग रसोइया"], ["production cook", "उत्पादन रसोइया"],
  ["commissary cook", "केंद्रीय रसोई रसोइया"],
  ["culinary intern", "पाक-कला प्रशिक्षु"], ["commis chef trainee", "सहायक शेफ प्रशिक्षु"],
  ["chef apprentice", "शेफ प्रशिक्षु"], ["chef de partie trainee", "विभागीय शेफ प्रशिक्षु"],
  ["cook trainee", "रसोइया प्रशिक्षु"], ["apprentice cook", "प्रशिक्षु रसोइया"],
  ["production cook trainee", "उत्पादन रसोइया प्रशिक्षु"], ["prep cook trainee", "तैयारी रसोइया प्रशिक्षु"],
  ["indian cuisine trainee", "भारतीय व्यंजन प्रशिक्षु"], ["tandoor cook trainee", "तंदूर रसोइया प्रशिक्षु"],
  ["chinese fast food trainee", "चीनी फास्ट फूड प्रशिक्षु"], ["south indian cooking trainee", "दक्षिण भारतीय पाक-कला प्रशिक्षु"],
  ["bakery trainee", "बेकरी प्रशिक्षु"], ["pastry trainee", "पेस्ट्री प्रशिक्षु"],
  ["bakery helper trainee", "बेकरी सहायक प्रशिक्षु"], ["confectionery trainee", "मिष्ठान्न प्रशिक्षु"],
  ["production kitchen trainee", "उत्पादन रसोई प्रशिक्षु"], ["central kitchen trainee", "केंद्रीय रसोई प्रशिक्षु"],
  ["cloud kitchen intern", "क्लाउड किचन प्रशिक्षु"], ["food packing intern", "भोजन पैकिंग प्रशिक्षु"],
  ["kitchen operations intern", "रसोई संचालन प्रशिक्षु"], ["kitchen hygiene intern", "रसोई स्वच्छता प्रशिक्षु"],
  ["store & inventory intern", "भंडार और माल-सूची प्रशिक्षु"], ["food safety intern", "खाद्य सुरक्षा प्रशिक्षु"],
  ["kitchen helper trainee", "रसोई सहायक प्रशिक्षु"], ["kitchen assistant trainee", "रसोई सहायक प्रशिक्षु"],
  ["food preparation trainee", "भोजन तैयारी प्रशिक्षु"], ["kitchen stewarding trainee", "रसोई परिचारक प्रशिक्षु"],
]);







const translateRolePhrase = (text) => {
  const replacements = [
    ["Executive Chef", "मुख्य शेफ"], ["Head Chef", "मुख्य शेफ"], ["Sous Chef", "सहायक मुख्य शेफ"],
    ["Chef de Partie", "विभागीय शेफ"], ["Commis Chef", "सहायक शेफ"], ["Pastry Chef", "पेस्ट्री शेफ"],
    ["Kitchen Helper", "रसोई सहायक"], ["Kitchen Assistant", "रसोई सहायक"], ["Kitchen Cleaner", "रसोई सफाई कर्मचारी"],
    ["Dishwasher", "बर्तन धोने वाला"], ["Utility Staff", "सहायक कर्मचारी"], ["Food Prep Assistant", "भोजन तैयारी सहायक"],
    ["Kitchen Manager", "रसोई प्रबंधक"], ["Kitchen Supervisor", "रसोई पर्यवेक्षक"], ["Store Keeper", "भंडार कर्मचारी"],
    ["Vegetable Cutter", "सब्ज़ी काटने वाला"], ["Food Packing Staff", "भोजन पैकिंग कर्मचारी"],
    ["Cook", "रसोइया"], ["Baker", "बेकर"], ["Helper", "सहायक"],
    ["Trainee", "प्रशिक्षु"], ["Training", "प्रशिक्षण"], ["Intern", "इंटर्न"], ["Apprentice", "प्रशिक्षु"],
  ];
  return replacements.reduce((result, [english, hindi]) => result.replace(new RegExp(`\\b${english}\\b`, "gi"), hindi), text);
};

export const translateOpportunityText = (value, language) => {
  const text = String(value || "");
  if (!text) return text;

  if (language !== "hi") return text;
  const normalized = text.trim().toLowerCase();
  if (HINDI_ROLE_NAMES.has(normalized)) return HINDI_ROLE_NAMES.get(normalized);
  if (HINDI_LABELS.has(normalized)) return HINDI_LABELS.get(normalized);
  return translateRolePhrase(text)
    .replace(/\bfull time\b/gi, "पूर्णकालिक")
    .replace(/\bpart time\b/gi, "अंशकालिक")
    .replace(/\bany experience\b/gi, "कोई भी अनुभव")
    .replace(/\bnot disclosed\b/gi, "उल्लेख नहीं किया गया")
    .replace(/\/month\b/gi, "/माह")
    .replace(/\bdays? ago\b/gi, "दिन पहले")
    .replace(/\bminutes? ago\b/gi, "मिनट पहले")
    .replace(/\bhours? ago\b/gi, "घंटे पहले")
    .replace(/\bmonths? ago\b/gi, "माह पहले")
    .replace(/\byears? ago\b/gi, "वर्ष पहले")
    .replace(/\bmonths?\b/gi, "माह")
    .replace(/\byears?\b/gi, "वर्ष")
    .replace(/\bapplicants?\b/gi, "आवेदक")
    .replace(/\bopenings?\b/gi, "रिक्तियां")
    .replace(/\bjust now\b/gi, "अभी")
    .replace(/\btoday\b/gi, "आज");
};

const HINDI_STATUS = new Map([
  ["applied", "आवेदन किया"], ["viewed", "देखा गया"], ["shortlisted", "चयनित सूची में"],
  ["interview", "साक्षात्कार"], ["offered", "प्रस्ताव मिला"], ["hired", "नियुक्त"],
  ["rejected", "अस्वीकृत"], ["withdrawn", "वापस लिया गया"], ["accepted", "स्वीकार किया गया"],
  ["declined", "अस्वीकार किया गया"], ["sent", "भेजा गया"], ["assigned", "सौंपा गया"],
  ["submitted", "जमा किया गया"],
  ["monthly", "मासिक"], ["yearly", "वार्षिक"], ["daily", "दैनिक"], ["hourly", "प्रति घंटा"],
]);



export const translateCandidateSystemText = (value, language) => {
  const text = String(value || "");
  if (!text) return text;

  if (language !== "hi") return text;
  const exactStatus = HINDI_STATUS.get(text.trim().toLowerCase());
  if (exactStatus) return exactStatus;
  const exactMessages = new Map([
    ["message sent.", "संदेश भेज दिया गया।"],
    ["assignment submitted.", "कार्य जमा हो गया।"],
    ["offer accepted.", "प्रस्ताव स्वीकार किया गया।"],
    ["offer declined.", "प्रस्ताव अस्वीकार किया गया।"],
    ["notification marked as read.", "सूचना को पढ़ा हुआ चिन्हित किया गया।"],
    ["all notifications marked as read.", "सभी सूचनाओं को पढ़ा हुआ चिन्हित किया गया।"],
  ]);
  const exactMessage = exactMessages.get(text.trim().toLowerCase());
  if (exactMessage) return exactMessage;

  const applicationUpdate = text.match(/^Your application for (.+) is now (.+)\.?$/i);
  if (applicationUpdate) {
    const status = HINDI_STATUS.get(applicationUpdate[2].replace(/\.$/, "").toLowerCase()) || applicationUpdate[2];
    return `${translateOpportunityText(applicationUpdate[1], language)} के लिए आपका आवेदन अब ${status} है।`;
  }
  const newMessage = text.match(/^New message about (.+)$/i);
  if (newMessage) return `${translateOpportunityText(newMessage[1], language)} के बारे में नया संदेश`;
  const assignment = text.match(/^Complete this assignment for (.+)\.?$/i);
  if (assignment) return `${translateOpportunityText(assignment[1], language)} के लिए यह कार्य पूरा करें।`;
  const offer = text.match(/^Review and respond to your offer for (.+)\.?$/i);
  if (offer) return `${translateOpportunityText(offer[1], language)} के प्रस्ताव को देखें और जवाब दें।`;
  const matchAlert = text.match(/^(\d+)% match: (.+)$/i);
  if (matchAlert) return `${matchAlert[1]}% मेल: ${translateOpportunityText(matchAlert[2], language)}`;

  return translateOpportunityText(text, language)
    .replace(/\bApplication status updated\b/gi, "आवेदन की स्थिति अपडेट हुई")
    .replace(/\bInterview reminder\b/gi, "साक्षात्कार स्मरण")
    .replace(/\bApplication update\b/gi, "आवेदन अपडेट")
    .replace(/\bCandidate plan expires soon\b/gi, "उम्मीदवार योजना जल्द समाप्त होगी")
    .replace(/\bNew assignment\b/gi, "नया कार्य")
    .replace(/\bOffer received\b/gi, "प्रस्ताव प्राप्त हुआ");
};
