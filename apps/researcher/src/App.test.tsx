import { greeting } from "@wecog/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { App } from "./App";

it("greets from the Researcher app", () => {
  expect(renderToStaticMarkup(<App />)).toContain(greeting("Researcher app"));
});
