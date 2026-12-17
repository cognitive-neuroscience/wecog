import { greeting } from "@wecog/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { App } from "./App";

it("greets from the Participant app", () => {
  expect(renderToStaticMarkup(<App />)).toContain(greeting("Participant app"));
});
