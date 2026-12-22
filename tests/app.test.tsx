// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App";
import { validate } from "../src/form";

beforeEach(() => { localStorage.clear(); location.hash = ""; });
afterEach(cleanup);

test("validation: required, email and trimmed blanks", () => {
  expect(validate({ name: "  ", email: "nope", service: "" })).toEqual({ name: "required", email: "email", service: "required" });
  expect(validate({ name: "Ana", email: "ana@example.com", service: "tune-up" })).toEqual({});
});

test("router page: valid, repeated and tampered events", async () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Send event" }));
  expect(await screen.findByText("Support agent")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Send it again" }));
  expect(await screen.findByText(/already handled/i)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Send tampered copy" }));
  expect(await screen.findByText(/signature does not match/i)).toBeTruthy();
});

test("sync page: an outage does not replace the stored copy", () => {
  location.hash = "#sync";
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Normal night" }));
  const before = screen.getByTestId("stored").textContent;
  fireEvent.click(screen.getByRole("button", { name: "Source outage" }));
  expect(screen.getByTestId("stored").textContent).toBe(before);
  expect(screen.getByText(/source returned no orders/i)).toBeTruthy();
});

test("form page: errors, language switch, draft and submit", () => {
  location.hash = "#form";
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Submit" }));
  expect(screen.getAllByText("This field is required.")).toHaveLength(3);
  fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Ana" } });
  fireEvent.change(screen.getByLabelText("Language"), { target: { value: "fil" } });
  expect((screen.getByLabelText("Pangalan mo") as HTMLInputElement).value).toBe("Ana");

  cleanup();
  render(<App />);
  expect((screen.getByLabelText("Pangalan mo") as HTMLInputElement).value).toBe("Ana");

  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ana@example.com" } });
  fireEvent.change(screen.getByLabelText("Serbisyo"), { target: { value: "tune-up" } });
  fireEvent.click(screen.getByRole("button", { name: "Ipasa" }));
  expect(screen.getByTestId("payload").textContent).toContain('"service": "tune-up"');
  expect(localStorage.length).toBe(0);
});

test("form page: a damaged saved draft does not break the page", () => {
  for (const bad of ["{broken", "null", '{"lang":"xx","values":{"name":5}}']) {
    localStorage.setItem("repair-draft", bad);
    location.hash = "#form";
    render(<App />);
    expect((screen.getByLabelText("Your name") as HTMLInputElement).value).toBe("");
    cleanup();
  }
});
