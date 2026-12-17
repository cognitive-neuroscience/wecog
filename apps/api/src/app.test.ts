import { appName } from "@wecog/shared";
import { afterAll, expect, it } from "vitest";
import { buildApp } from "./app";

const app = buildApp();
afterAll(() => app.close());

it("GET /health reports ok with the app name", async () => {
  const response = await app.inject({ method: "GET", url: "/health" });

  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ status: "ok", app: appName });
});
