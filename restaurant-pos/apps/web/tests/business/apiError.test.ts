import { describe, expect, it } from "vitest";
import { apiErrorMessage } from "../../src/components/business/apiError";

describe("apiErrorMessage", () => {
  it("prefers a server message over the fallback", () => {
    expect(apiErrorMessage({ response: { data: { message: "Refund exceeds the outstanding paid amount" } } }, "Failed"))
      .toBe("Refund exceeds the outstanding paid amount");
  });

  it("handles string, array and unknown error payloads", () => {
    expect(apiErrorMessage({ response: { data: "Branch code is required" } }, "Failed")).toBe("Branch code is required");
    expect(apiErrorMessage({ response: { data: { message: ["Invalid value", "Other"] } } }, "Failed")).toBe("Invalid value");
    expect(apiErrorMessage(null, "Failed")).toBe("Failed");
  });
});
