import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import ErrorPage from "@/app/error";
import { axe } from "@/test-utils/axe";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ErrorPage", () => {
  it("focuses the heading, logs the error, and offers recovery actions", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const retry = vi.fn();
    const user = userEvent.setup();

    render(<ErrorPage error={new Error("boom")} retry={retry} />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /something went wrong/i,
      }),
    ).toHaveFocus();
    expect(consoleError).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(retry).toHaveBeenCalledTimes(1);

    expect(
      screen.getByRole("link", { name: /back to the start/i }),
    ).toHaveAttribute("href", "/");
    expect(
      screen.getByText(/AI-generated content can be inaccurate/i),
    ).toBeInTheDocument();
  });

  it("has no WCAG 2.1 A/AA violations", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { container } = render(
      <ErrorPage error={new Error("boom")} retry={vi.fn()} />,
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
