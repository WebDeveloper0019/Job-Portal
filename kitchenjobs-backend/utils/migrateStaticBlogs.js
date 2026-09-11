import "../config/loadEnv.js";
import connectDB from "../config/connectDB.js";
import BlogPost from "../models/BlogPost.js";
import BlogCategory from "../models/BlogCategory.js";

const articles = [
  {
    slug: "how-to-write-chef-resume", title: "How To Write A Professional Chef Resume", category: "resume_tips", publishedAt: new Date("2026-06-18T04:30:00.000Z"), isFeatured: true,
    excerpt: "Learn how to create a clean and effective chef resume that highlights your kitchen skills, experience and achievements.",
    summary: "A strong chef resume quickly explains your role, experience, cuisine knowledge, practical skills and measurable kitchen achievements.",
    content: "## Why a strong chef resume matters\n\nA chef resume is more than a work history document. It shows your kitchen experience, food knowledge, hygiene standards, leadership ability and ability to work under pressure.\n\n## Start with a clear profile summary\n\nWrite a short summary that explains your role, total experience, cuisine knowledge and strongest kitchen skills.\n\n## Mention your kitchen skills\n\nAdd skills like food preparation, menu planning, Indian cuisine, continental cuisine, bakery, hygiene standards, inventory handling and team coordination.\n\n## Add experience properly\n\nWrite your previous job title, restaurant or hotel name, location and responsibilities. Keep every point clear and result-focused.",
    finalThought: "Keep your resume clear, honest and focused on the kitchen work you can perform. Update it whenever you learn a new skill or complete a meaningful responsibility.",
    coverImage: { url: "/images/blogs/chef-resume.webp", alt: "Chef preparing a professional resume" },
    tags: ["chef", "resume", "career"],
    translations: { hi: {
      title: "एक अच्छा शेफ रिज्यूमे कैसे बनाएं", excerpt: "ऐसा साफ़ और असरदार शेफ रिज्यूमे बनाना सीखें जिसमें आपके किचन कौशल, अनुभव और उपलब्धियां स्पष्ट हों।", summary: "एक अच्छा शेफ रिज्यूमे आपकी भूमिका, अनुभव, व्यंजनों की जानकारी, व्यावहारिक कौशल और किचन की उपलब्धियों को जल्दी और साफ़ तरीके से बताता है।",
      content: "## अच्छा शेफ रिज्यूमे क्यों जरूरी है\n\nशेफ रिज्यूमे केवल पुराने काम की सूची नहीं है। यह आपका किचन अनुभव, भोजन की जानकारी, सफाई के नियम, नेतृत्व और दबाव में काम करने की क्षमता दिखाता है।\n\n## साफ़ प्रोफ़ाइल सारांश से शुरू करें\n\nअपनी भूमिका, कुल अनुभव, खाने की शैली की जानकारी और सबसे अच्छे किचन कौशल के बारे में छोटा सारांश लिखें।\n\n## अपने किचन कौशल लिखें\n\nभोजन तैयार करना, मेन्यू बनाना, भारतीय और कॉन्टिनेंटल खाना, बेकरी, सफाई, सामान संभालना और टीम समन्वय जैसे कौशल जोड़ें।\n\n## अनुभव सही तरह से जोड़ें\n\nअपनी पिछली भूमिका, रेस्टोरेंट या होटल का नाम, स्थान और जिम्मेदारियां लिखें। जानकारी साफ़ और नतीजे पर आधारित रखें।",
      finalThought: "रिज्यूमे को साफ़, सच्चा और अपने वास्तविक किचन काम पर केंद्रित रखें। नया कौशल सीखने या महत्वपूर्ण जिम्मेदारी पूरी करने पर इसे अपडेट करें।", coverImageAlt: "पेशेवर रिज्यूमे तैयार करता शेफ",
    } },
  },
  {
    slug: "top-interview-questions-for-cooks", title: "Top Interview Questions For Cooks And Kitchen Staff", category: "interview_guide", publishedAt: new Date("2026-06-15T04:30:00.000Z"),
    excerpt: "Prepare for your next kitchen interview with common questions asked by hotels, restaurants and cloud kitchens.", summary: "Prepare concise examples about your kitchen experience, cuisine knowledge, shift availability, food safety habits and performance under pressure.",
    content: "## Common kitchen interview questions\n\nEmployers usually ask about your previous kitchen experience, cuisine knowledge, shift flexibility, food safety and ability to handle pressure.\n\n## Explain your experience clearly\n\nShare what type of kitchen you worked in, your daily responsibilities and the kind of dishes you prepared.\n\n## Talk about hygiene and safety\n\nHotels and restaurants value cleanliness. Mention your knowledge of food handling, storage, personal hygiene and kitchen safety.", finalThought: "Practice short, truthful answers before the interview and support them with examples from your real work. Clear communication builds recruiter confidence.",
    coverImage: { url: "/images/blogs/cook-interview.webp", alt: "Cook attending a kitchen job interview" }, tags: ["cook", "interview", "kitchen staff"],
    translations: { hi: { title: "कुक और किचन कर्मचारियों के इंटरव्यू के मुख्य सवाल", excerpt: "होटल, रेस्टोरेंट और क्लाउड किचन में पूछे जाने वाले आम सवालों से अगले इंटरव्यू की तैयारी करें।", summary: "अपने किचन अनुभव, व्यंजनों की जानकारी, शिफ्ट उपलब्धता, खाद्य सुरक्षा और दबाव में काम करने के संक्षिप्त उदाहरण तैयार रखें।", content: "## किचन इंटरव्यू के आम सवाल\n\nनियोक्ता आम तौर पर पिछले किचन अनुभव, खाने की जानकारी, शिफ्ट में काम, खाद्य सुरक्षा और दबाव संभालने के बारे में पूछते हैं।\n\n## अपना अनुभव साफ़ बताएं\n\nबताएं कि आपने किस तरह के किचन में काम किया, रोज़ क्या जिम्मेदारियां थीं और कौन से व्यंजन बनाए।\n\n## सफाई और सुरक्षा की जानकारी दें\n\nहोटल और रेस्टोरेंट सफाई को महत्व देते हैं। भोजन संभालने, भंडारण, व्यक्तिगत सफाई और किचन सुरक्षा की जानकारी बताएं।", finalThought: "इंटरव्यू से पहले छोटे और सच्चे जवाबों का अभ्यास करें और अपने वास्तविक काम के उदाहरण दें। साफ़ बातचीत नियोक्ता का भरोसा बढ़ाती है।", coverImageAlt: "किचन नौकरी का इंटरव्यू देता कुक" } },
  },
  {
    slug: "how-to-get-hotel-job-in-india", title: "How To Get A Hotel Job In India", category: "career_advice", publishedAt: new Date("2026-06-10T04:30:00.000Z"),
    excerpt: "A simple career guide for candidates looking for hotel jobs in kitchens, housekeeping, service and operations.", summary: "Choose a suitable hotel department, complete a professional profile and apply consistently to verified roles that match your skills and location.",
    content: "## Choose the right hotel role\n\nHotels hire for kitchen, service, housekeeping, front office, bakery, stewarding and operations. Choose a role based on your skills and experience.\n\n## Build a professional profile\n\nKeep your resume updated with your experience, skills, city preference, expected salary and availability.\n\n## Apply consistently\n\nApply to relevant hotel openings and keep your phone active for recruiter calls.", finalThought: "A focused profile and steady applications work better than applying everywhere. Prioritize verified openings that genuinely match your experience.",
    coverImage: { url: "/images/blogs/hotel-job.webp", alt: "Hospitality professional working at an Indian hotel" }, tags: ["hotel", "career", "jobs in India"],
    translations: { hi: { title: "भारत में होटल की नौकरी कैसे पाएं", excerpt: "किचन, हाउसकीपिंग, सेवा और संचालन में होटल की नौकरी खोजने वाले उम्मीदवारों के लिए आसान मार्गदर्शिका।", summary: "सही होटल विभाग चुनें, पेशेवर प्रोफ़ाइल पूरी करें और अपने कौशल व स्थान से मेल खाने वाली सत्यापित नौकरियों में नियमित आवेदन करें।", content: "## सही होटल भूमिका चुनें\n\nहोटल किचन, सेवा, हाउसकीपिंग, फ्रंट ऑफिस, बेकरी, स्टीवर्डिंग और संचालन के लिए भर्ती करते हैं। अपने कौशल और अनुभव के अनुसार भूमिका चुनें।\n\n## अच्छी प्रोफ़ाइल बनाएं\n\nअपने अनुभव, कौशल, पसंदीदा शहर, अपेक्षित वेतन और उपलब्धता के साथ रिज्यूमे अपडेट रखें।\n\n## नियमित आवेदन करें\n\nकाम से मेल खाने वाली होटल नौकरियों में आवेदन करें और नियोक्ता के फोन के लिए मोबाइल चालू रखें।", finalThought: "हर जगह आवेदन करने के बजाय पूरी प्रोफ़ाइल और नियमित आवेदन बेहतर परिणाम देते हैं। अपने अनुभव से मेल खाने वाली सत्यापित नौकरियों को प्राथमिकता दें।", coverImageAlt: "भारतीय होटल में काम करता हॉस्पिटैलिटी कर्मचारी" } },
  },
  {
    slug: "bakery-career-guide", title: "Bakery Career Guide For Beginners", category: "bakery_jobs", publishedAt: new Date("2026-06-05T04:30:00.000Z"),
    excerpt: "Understand bakery career paths, skills required and job opportunities in hotels, cafes and bakeries.", summary: "Begin with accurate measurements, temperature control, hygiene and a small portfolio, then choose entry-level bakery roles that build practical experience.",
    content: "## Start with basic bakery skills\n\nLearn bread making, cakes, pastries, measurements, baking temperature, decoration and kitchen hygiene.\n\n## Where bakery professionals can work\n\nBakers can work in hotels, cafes, restaurants, cloud kitchens, retail bakeries and catering companies.", finalThought: "Consistency matters in bakery work. Practice the fundamentals, record your best products and seek roles where an experienced baker can review your technique.",
    coverImage: { url: "/images/blogs/bakery-career.webp", alt: "Beginner baker learning pastry skills" }, tags: ["bakery", "beginner", "career"],
    translations: { hi: { title: "शुरुआती लोगों के लिए बेकरी करियर मार्गदर्शिका", excerpt: "होटल, कैफ़े और बेकरी में करियर के रास्ते, जरूरी कौशल और नौकरी के अवसर समझें।", summary: "सही माप, तापमान नियंत्रण, सफाई और छोटे पोर्टफोलियो से शुरुआत करें, फिर व्यावहारिक अनुभव देने वाली शुरुआती बेकरी भूमिका चुनें।", content: "## बेकरी के बुनियादी कौशल सीखें\n\nब्रेड, केक और पेस्ट्री बनाना, सही माप, तापमान, सजावट और किचन सफाई सीखें।\n\n## बेकर कहां काम कर सकते हैं\n\nबेकर होटल, कैफ़े, रेस्टोरेंट, क्लाउड किचन, खुदरा बेकरी और केटरिंग कंपनी में काम कर सकते हैं।", finalThought: "बेकरी काम में निरंतरता जरूरी है। बुनियादी कौशल का अभ्यास करें, अपने अच्छे उत्पादों का पोर्टफोलियो बनाएं और ऐसी भूमिका चुनें जहां अनुभवी बेकर आपकी तकनीक सुधार सके।", coverImageAlt: "पेस्ट्री कौशल सीखता शुरुआती बेकर" } },
  },
];

await connectDB();
for (const article of articles) {
  await BlogCategory.updateOne({ slug: article.category }, { $setOnInsert: { name: article.category.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()), slug: article.category, status: "active" } }, { upsert: true });
  await BlogPost.updateOne({ slug: article.slug }, { $set: { ...article, status: "published", seo: { title: article.title, description: article.excerpt, keywords: article.tags } } }, { upsert: true, runValidators: true });
}
console.log(`Migrated ${articles.length} static articles into published CMS records.`);
process.exit(0);
