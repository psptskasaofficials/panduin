import { decodeV11Answer, normalizeV11AnswerKey, serializeV11Answer } from "../../src/lib/v1_1AssessmentAnswers.ts";

Deno.test("V1.1 single-choice answers serialize as option indexes", () => {
  if (serializeV11Answer("pg_tunggal", 2, 4) !== 2) throw new Error("single choice index mismatch");
  if (serializeV11Answer("pg_tunggal", 4, 4) !== null) throw new Error("out-of-range single choice must be blank");
});

Deno.test("V1.1 multiple-response answers serialize as sorted unique indexes", () => {
  const actual = serializeV11Answer("pgk_mcma", [3, 1, 3], 4);
  if (JSON.stringify(actual) !== "[1,3]") throw new Error("MCMA answer shape mismatch");
  if (serializeV11Answer("pgk_mcma", [], 4) !== null) throw new Error("empty MCMA must be blank");
  if (serializeV11Answer("pgk_mcma", [4], 4) !== null) throw new Error("out-of-range MCMA must be blank");
});

Deno.test("V1.1 category answers serialize as complete boolean arrays", () => {
  const actual = serializeV11Answer("pgk_kategori", { "0": true, "1": false, "2": true }, 3);
  if (JSON.stringify(actual) !== "[true,false,true]") throw new Error("category answer shape mismatch");
  if (serializeV11Answer("pgk_kategori", { "0": true, "1": false }, 3) !== null) {
    throw new Error("incomplete category answer must be blank");
  }
});

Deno.test("V1.1 stored UI answer decoding fails closed", () => {
  if (decodeV11Answer(undefined) !== null) throw new Error("missing answer must be null");
  if (decodeV11Answer("{bad") !== null) throw new Error("malformed answer must be null");
  if (decodeV11Answer("[1,2]") instanceof Array === false) throw new Error("valid array was not decoded");
});

Deno.test("V1.1 answer keys are validated and canonicalized by question type", () => {
  if (normalizeV11AnswerKey("pg_tunggal", 1, 4) !== 1) throw new Error("single-choice key mismatch");
  if (JSON.stringify(normalizeV11AnswerKey("pgk_mcma", [3, 1], 4)) !== "[1,3]") {
    throw new Error("MCMA answer key must be sorted");
  }
  if (JSON.stringify(normalizeV11AnswerKey("pgk_kategori", [true, false, true], 3)) !== "[true,false,true]") {
    throw new Error("category answer key mismatch");
  }
  for (const invalid of [
    normalizeV11AnswerKey("pg_tunggal", "1", 4),
    normalizeV11AnswerKey("pgk_mcma", [1, 1], 4),
    normalizeV11AnswerKey("pgk_kategori", [true, 1, false], 3),
    normalizeV11AnswerKey("pgk_kategori", [true, false], 3),
  ]) {
    if (invalid !== null) throw new Error("invalid answer key was accepted");
  }
});
