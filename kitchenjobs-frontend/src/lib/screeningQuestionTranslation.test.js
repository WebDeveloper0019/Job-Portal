import assert from "node:assert/strict";
import test from "node:test";

import {
  translateScreeningOption,
  translateScreeningQuestion,
} from "./screeningQuestionTranslation.js";

test("standard internship questions translate without changing their identity", () => {
  const question = {
    id: "default-education",
    question: "What are you currently studying or recently completed?",
  };
  assert.equal(
    translateScreeningQuestion(question, "hi"),
    "आप अभी क्या पढ़ रहे हैं या हाल ही में क्या पूरा किया है?"
  );
  assert.equal(translateScreeningQuestion(question, "en"), question.question);
});

test("standard screening choices display in the selected language", () => {
  assert.equal(translateScreeningOption("2-3 Months", "hi"), "2-3 महीने");
  assert.equal(translateScreeningOption("Yes", "hinglish"), "Haan");
});

test("custom recruiter questions and options remain intact when no trusted translation exists", () => {
  assert.equal(
    translateScreeningQuestion({ id: "custom-1", question: "Can you make momos?" }, "hi"),
    "Can you make momos?"
  );
  assert.equal(translateScreeningOption("Morning shift", "hi"), "Morning shift");
});

test("server translations display custom text without replacing submitted source values", () => {
  assert.equal(
    translateScreeningQuestion({
      id: "custom-2",
      question: "Can you make momos?",
      translatedQuestion: "क्या आप मोमो बना सकते हैं?",
    }, "hi"),
    "क्या आप मोमो बना सकते हैं?"
  );
  assert.equal(
    translateScreeningOption("Morning shift", "hi", "सुबह की शिफ्ट"),
    "सुबह की शिफ्ट"
  );
});
