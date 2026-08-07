import test from "node:test";
import assert from "node:assert/strict";
import {
  parseCandidateVoice,
  parseCandidateVoiceField,
  parseVoiceConfirmation,
  suggestCandidateRoles,
} from "./candidateVoiceParser.js";

const roles = ["Dishwasher", "Kitchen Cleaner", "Kitchen Helper", "Vegetable Cutter", "Tandoor Chef", "Cook", "Waiter", "Food Packing Staff", "Momos Maker", "Chaat Maker", "Dosa Maker", "Tea Maker", "Chinese Fast Food Cook"];
const cities = ["Delhi", "Noida", "Mumbai", "Gurugram"];

test("extracts canonical work and city from natural Hinglish", () => {
  const result = parseCandidateVoice({
    transcript: "Mujhe Delhi mein bartan dhone ka kaam chahiye",
    roleOptions: roles,
    cityOptions: cities,
  });
  assert.equal(result.patch.preferredRole, "Dishwasher");
  assert.equal(result.patch.preferredLocation, "Delhi");
  assert.ok(result.patch.skills.includes("Dishwashing"));
});

test("extracts Hindi role, experience and city", () => {
  const result = parseCandidateVoice({
    transcript: "मैं नोएडा में तीन साल से रोटी बनाता हूं",
    roleOptions: roles,
    cityOptions: cities,
  });
  assert.equal(result.patch.preferredRole, "Tandoor Chef");
  assert.equal(result.patch.preferredLocation, "Noida");
  assert.equal(result.patch.experience, "3 Years");
});

test("extracts salary and immediate availability", () => {
  const result = parseCandidateVoice({
    transcript: "Mumbai mein waiter 30 hazar mahina aur turant joining",
    roleOptions: roles,
    cityOptions: cities,
  });
  assert.equal(result.patch.preferredRole, "Waiter");
  assert.equal(result.patch.expectedSalaryMin, "30000");
  assert.equal(result.patch.salaryPeriod, "monthly");
  assert.equal(result.patch.noticePeriod, "Immediate");
});

test("fails safely when no known entity is present", () => {
  const result = parseCandidateVoice({
    transcript: "hotel mein kuch kaam tha",
    roleOptions: roles,
    cityOptions: cities,
  });
  assert.equal(result.confidence, 0);
  assert.deepEqual(result.patch, {});
});

test("preserves a local street-food role instead of reducing it to generic cook", () => {
  const result = parseCandidateVoice({
    transcript: "Main Delhi mein momos banata hoon",
    roleOptions: roles,
    cityOptions: cities,
  });
  assert.equal(result.patch.preferredRole, "Momos Maker");
  assert.equal(result.patch.preferredLocation, "Delhi");
  assert.ok(result.patch.skills.includes("Momos Making"));
});

test("understands Hindi street-food work descriptions", () => {
  const result = parseCandidateVoice({
    transcript: "मैं नोएडा में चाट और गोलगप्पे बनाता हूं",
    roleOptions: roles,
    cityOptions: cities,
  });
  assert.equal(result.patch.preferredRole, "Chaat Maker");
  assert.ok(result.patch.skills.includes("Chaat Preparation"));
});

test("understands a short native-Hindi Chinese cook answer", () => {
  const result = parseCandidateVoice({
    transcript: "मैं चाइनीस बनाता हूं",
    roleOptions: roles,
    cityOptions: cities,
  });
  assert.equal(result.patch.preferredRole, "Chinese Fast Food Cook");
  assert.ok(result.patch.skills.includes("Chinese Fast Food"));
});

test("understands native-Hindi kitchen cleaning", () => {
  const result = parseCandidateVoice({
    transcript: "मैं किचन की सफाई करता हूं",
    roleOptions: roles,
    cityOptions: cities,
  });
  assert.equal(result.patch.preferredRole, "Kitchen Cleaner");
  assert.ok(result.patch.skills.includes("Kitchen Cleaning"));
});

test("understands safe one-word Hindi job answers", () => {
  const cases = [
    ["सफाई", "Kitchen Cleaner"],
    ["बर्तन", "Dishwasher"],
    ["हेल्पर", "Kitchen Helper"],
    ["तंदूर", "Tandoor Chef"],
    ["चाइनीस", "Chinese Fast Food Cook"],
  ];
  for (const [transcript, expectedRole] of cases) {
    const result = parseCandidateVoice({
      transcript,
      roleOptions: roles,
      cityOptions: cities,
    });
    assert.equal(result.patch.preferredRole, expectedRole, transcript);
  }
});

test("understands other common native-Hindi kitchen duties", () => {
  const cases = [
    ["मैं बर्तन धोता हूं", "Dishwasher"],
    ["मैं शेफ की मदद करता हूं", "Kitchen Helper"],
    ["मैं सब्जी काटता हूं", "Vegetable Cutter"],
    ["मैं खाना बनाता हूं", "Cook"],
    ["मैं तंदूर में रोटी लगाता हूं", "Tandoor Chef"],
  ];
  for (const [transcript, expectedRole] of cases) {
    const result = parseCandidateVoice({
      transcript,
      roleOptions: roles,
      cityOptions: cities,
    });
    assert.equal(result.patch.preferredRole, expectedRole, transcript);
  }
});

test("field-specific parsing never leaks answers into another profile field", () => {
  const result = parseCandidateVoiceField({
    field: "city",
    transcript: "Delhi mein waiter 30 hazar mahina aur turant joining",
    roleOptions: roles,
    cityOptions: cities,
  });
  assert.deepEqual(result.patch, {
    preferredLocation: "Delhi",
    city: "Delhi",
  });
});

test("task descriptions return explainable role choices", () => {
  const suggestions = suggestCandidateRoles({
    transcript: "Main sabzi kaat-ta hoon aur chef ki help karta hoon",
    roleOptions: roles,
  });
  assert.equal(suggestions[0].role, "Kitchen Helper");
  assert.ok(suggestions[0].skills.includes("Vegetable Cutting"));
});

test("regional task phrases map to a role", () => {
  const marathi = suggestCandidateRoles({ transcript: "मी भांडी धुणे काम करतो", roleOptions: roles });
  const bengali = suggestCandidateRoles({ transcript: "আমি খাবার পরিবেশন করি", roleOptions: roles });
  const tamil = suggestCandidateRoles({ transcript: "நான் சமையல் செய்கிறேன்", roleOptions: roles });
  assert.equal(marathi[0].role, "Dishwasher");
  assert.equal(bengali[0].role, "Waiter");
  assert.equal(tamil[0].role, "Cook");
});

test("voice confirmation understands common yes and no answers", () => {
  assert.equal(parseVoiceConfirmation("haan sahi hai"), true);
  assert.equal(parseVoiceConfirmation("nahi galat hai"), false);
  assert.equal(parseVoiceConfirmation("maybe later"), null);
});
