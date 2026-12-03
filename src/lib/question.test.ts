import { describe, expect, it } from "vitest";
import { QUESTION_LIMITS, checkQuestion, readQuestion } from "./question";

function form(values: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) formData.set(key, value);
  return formData;
}

const good = {
  name: "Sam Taylor",
  phone: "07700 900123",
  email: "sam@example.com",
  message: "Do you refurbish 21 inch wheels?",
};

describe("readQuestion", () => {
  it("trims the space around each field", () => {
    expect(readQuestion(form({ ...good, name: "  Sam Taylor ", message: "\nHello\n" }))).toEqual({
      ...good,
      name: "Sam Taylor",
      message: "Hello",
    });
  });

  it("treats a missing field as empty", () => {
    expect(readQuestion(form({ name: "Sam" }))).toEqual({
      name: "Sam",
      phone: "",
      email: "",
      message: "",
    });
  });

  it("cuts off text that is longer than the limit", () => {
    const fields = readQuestion(form({ ...good, message: "a".repeat(5000) }));
    expect(fields.message).toHaveLength(QUESTION_LIMITS.message);
  });
});

describe("checkQuestion", () => {
  it("accepts a complete form", () => {
    expect(checkQuestion(good)).toEqual({});
  });

  it("asks for every field that is empty", () => {
    expect(checkQuestion({ name: "", phone: "", email: "", message: "" })).toEqual({
      name: "Enter your name.",
      phone: "Enter your phone number.",
      email: "Enter your email address.",
      message: "Enter your message.",
    });
  });

  it.each(["07700 900123", "+44 7700 900123", "(01992) 555-0123", "01992555012"])(
    "accepts the phone number %s",
    (phone) => {
      expect(checkQuestion({ ...good, phone }).phone).toBeUndefined();
    },
  );

  it.each(["12345", "call me", "07700 900123 ext 4", "0".repeat(16)])(
    "rejects the phone number %s",
    (phone) => {
      expect(checkQuestion({ ...good, phone }).phone).toBe(
        "Enter a phone number, like 07700 900123.",
      );
    },
  );

  it.each(["sam", "sam@", "sam@example", "sam @example.com"])(
    "rejects the email address %s",
    (email) => {
      expect(checkQuestion({ ...good, email }).email).toBe(
        "Enter an email address, like name@example.com.",
      );
    },
  );
});
