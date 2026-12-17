import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Heading } from "./index";

it("renders its text as a heading", () => {
  expect(renderToStaticMarkup(<Heading>Hello</Heading>)).toBe("<h1>Hello</h1>");
});
