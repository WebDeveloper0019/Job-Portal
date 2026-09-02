import test from "node:test";
import assert from "node:assert/strict";
import {
  parseCandidateVoice,
  parseCandidateVoiceField,
  parseVoiceConfirmation,
  suggestCandidateRoles,
} from "./candidateVoiceParser.js";
import { INDIA_CITIES, INDIA_STATES } from "../data/indiaLocations.js";

const roles = ["Dishwasher", "Kitchen Cleaner", "Kitchen Helper", "Vegetable Cutter", "Tandoor Chef", "Cook", "Waiter", "Food Packing Staff", "Momos Maker", "Chaat Maker", "Dosa Maker", "Tea Maker", "Chinese Fast Food Cook"];
const cities = ["Delhi", "Noida", "Mumbai", "Gurugram"];

test("extracts canonical work and city from a natural Hindi answer", () => {
  const result = parseCandidateVoice({
    transcript: "मुझे दिल्ली में बर्तन धोने का काम चाहिए",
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
    transcript: "मुंबई में वेटर, 30 हजार महीना और तुरंत काम शुरू",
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
    transcript: "होटल में कुछ काम था",
    roleOptions: roles,
    cityOptions: cities,
  });
  assert.equal(result.confidence, 0);
  assert.deepEqual(result.patch, {});
});

test("preserves a local street-food role instead of reducing it to generic cook", () => {
  const result = parseCandidateVoice({
    transcript: "मैं दिल्ली में मोमोज बनाता हूं",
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
    transcript: "दिल्ली में वेटर, 30 हजार महीना और तुरंत काम शुरू",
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
    transcript: "मैं सब्जी काटता हूं और शेफ की मदद करता हूं",
    roleOptions: roles,
  });
  assert.equal(suggestions[0].role, "Kitchen Helper");
  assert.ok(suggestions[0].skills.includes("Vegetable Cutting"));
});

test("recognizes every Indian state as a voice location", () => {
  for (const state of INDIA_STATES) {
    const result = parseCandidateVoiceField({
      field: "city",
      transcript: state,
      cityOptions: INDIA_CITIES,
      stateOptions: INDIA_STATES,
    });
    assert.equal(result.patch.preferredLocation, state, state);
    assert.equal(result.patch.city, undefined, state);
  }
});

test("recognizes Hindi states and Hindi-spoken cities", () => {
  const cases = [
    ["मुझे पंजाब में काम चाहिए", "Punjab", undefined],
    ["लुधियाना में नौकरी", "Ludhiana", "Ludhiana"],
    ["अमृतसर", "Amritsar", "Amritsar"],
    ["भोपाल में", "Bhopal", "Bhopal"],
  ];
  for (const [transcript, location, city] of cases) {
    const result = parseCandidateVoiceField({ field: "city", transcript, cityOptions: INDIA_CITIES, stateOptions: INDIA_STATES });
    assert.equal(result.patch.preferredLocation, location, transcript);
    assert.equal(result.patch.city, city, transcript);
  }
});

test("understands spoken monthly salary ranges in English and Hindi", () => {
  const cases = [
    ["25000 to 30000 monthly", "25000", "30000"],
    ["25 to 30 thousand salary", "25000", "30000"],
    ["पच्चीस से तीस हजार महीना", "25000", "30000"],
    ["salary 25 to 30000", "25000", "30000"],
  ];
  for (const [transcript, minimum, maximum] of cases) {
    const result = parseCandidateVoiceField({ field: "salary", transcript });
    assert.equal(result.patch.expectedSalaryMin, minimum, transcript);
    assert.equal(result.patch.expectedSalaryMax, maximum, transcript);
    assert.equal(result.patch.salaryPeriod, "monthly", transcript);
  }
});

test("does not guess a salary from an unrelated small number", () => {
  const result = parseCandidateVoiceField({ field: "salary", transcript: "25" });
  assert.deepEqual(result.patch, {});
});

test("maps Hindi chicken-cutting work to the closest available related role", () => {
  const cuttingRoles = ["Vegetable Cutter", "Butcher", "Cook"];
  for (const transcript of ["मैं मुर्गी काटने वाला हूं", "मूजी काटने वाला"]) {
    const result = parseCandidateVoiceField({
      field: "role",
      transcript,
      roleOptions: cuttingRoles,
    });
    assert.equal(result.suggestions[0]?.role, "Butcher", transcript);
    assert.equal(result.patch.preferredRole, "Butcher", transcript);
    assert.ok(result.patch.skills.includes("Poultry Preparation"), transcript);
  }
});

test("prefers the exact poultry cutter role when it is available", () => {
  const suggestions = suggestCandidateRoles({
    transcript: "मैं मुर्गी काटने वाला हूं",
    roleOptions: ["Poultry Cutter", "Meat Cutter", "Butcher", "Vegetable Cutter"],
  });
  assert.equal(suggestions[0]?.role, "Poultry Cutter");
});

test("keeps vegetable cutting separate from poultry and meat cutting", () => {
  for (const transcript of ["मैं सब्जी काटने वाला हूं", "मैं मूली काटने वाला हूं"]) {
    const suggestions = suggestCandidateRoles({
      transcript,
      roleOptions: ["Vegetable Cutter", "Butcher", "Cook"],
    });
    assert.equal(suggestions[0]?.role, "Vegetable Cutter", transcript);
    assert.ok(suggestions[0]?.skills.includes("Vegetable Cutting"), transcript);
  }
});

test("English and Hindi task phrases map to a role", () => {
  const english = suggestCandidateRoles({ transcript: "I wash utensils", roleOptions: roles });
  const hindi = suggestCandidateRoles({ transcript: "मैं खाना परोसता हूं", roleOptions: roles });
  assert.equal(english[0].role, "Dishwasher");
  assert.equal(hindi[0].role, "Waiter");
});

test("voice confirmation understands common yes and no answers", () => {
  assert.equal(parseVoiceConfirmation("हां, सही है"), true);
  assert.equal(parseVoiceConfirmation("नहीं, गलत है"), false);
  assert.equal(parseVoiceConfirmation("maybe later"), null);
});
