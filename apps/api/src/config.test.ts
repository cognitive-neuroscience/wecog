import { describe, expect, it } from "vitest";
import { readListenOptions } from "./config";

describe("readListenOptions", () => {
  it("defaults to 127.0.0.1:3000 when PORT and API_HOST are unset", () => {
    expect(readListenOptions({})).toEqual({ host: "127.0.0.1", port: 3000 });
  });

  it("treats an empty PORT or a blank API_HOST as unset", () => {
    expect(readListenOptions({ PORT: "", API_HOST: "  " })).toEqual({
      host: "127.0.0.1",
      port: 3000,
    });
  });

  it("reads PORT and API_HOST from the environment", () => {
    expect(readListenOptions({ PORT: "4000", API_HOST: "0.0.0.0" })).toEqual({
      host: "0.0.0.0",
      port: 4000,
    });
  });

  it("trims spaces around API_HOST", () => {
    expect(readListenOptions({ API_HOST: " 0.0.0.0 " }).host).toBe("0.0.0.0");
  });

  it("ignores the generic HOST variable that some shells set to the machine name", () => {
    expect(readListenOptions({ HOST: "build-box-01" }).host).toBe("127.0.0.1");
  });

  it("accepts the edge ports 1 and 65535", () => {
    expect(readListenOptions({ PORT: "1" }).port).toBe(1);
    expect(readListenOptions({ PORT: "65535" }).port).toBe(65535);
  });

  it.each(["abc", "0", "65536", "-1", "3000.5", "3000abc", " 3000", "1e3"])(
    "rejects PORT=%j",
    (port) => {
      expect(() => readListenOptions({ PORT: port })).toThrow(
        `PORT must be a whole number from 1 to 65535, got "${port}"`,
      );
    },
  );
});
