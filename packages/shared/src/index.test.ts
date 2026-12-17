import { describe, expect, it } from "vitest";
import { greeting } from "./index";

describe("greeting", () => {
  it("says hello from the named part of the app", () => {
    expect(greeting("the API")).toBe("Hello from wecog: the API");
  });
});
