// @vitest-environment jsdom
import { expect, test, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Page from "../app/page";
test("registration switch and authentication error", async () => {
  vi.stubGlobal("fetch", async () => ({
    ok: false,
    json: async () => ({ error: "Sign in again" }),
  }));
  render(<Page />);
  fireEvent.click(screen.getByText("Create a workspace"));
  expect(screen.getByText("Register")).toBeTruthy();
  fireEvent.click(screen.getByText("Back to sign in"));
  fireEvent.submit(screen.getByText("Sign in").closest("form"));
  expect(await screen.findByText("Sign in again")).toBeTruthy();
});
