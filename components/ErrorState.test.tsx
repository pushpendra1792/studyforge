import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ErrorState } from "@/components/ErrorState";
import { axe } from "@/test-utils/axe";

afterEach(() => {
  vi.useRealTimers();
});

describe("ErrorState", () => {
  it("uses role=alert, focuses the heading, and offers retry when retryable", () => {
    render(<ErrorState code="TIMEOUT" onRetry={vi.fn()} />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /something went wrong/i }),
    ).toHaveFocus();
    expect(screen.getByText(/took too long/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /try again/i }),
    ).toBeInTheDocument();
  });

  it("does not offer retry for a non-retryable configuration error", () => {
    render(<ErrorState code="MISCONFIGURED" onRetry={vi.fn()} />);

    expect(screen.getByText(/not set up correctly/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /try again/i }),
    ).not.toBeInTheDocument();
  });

  it("invokes the sample notes action", () => {
    const onUseSample = vi.fn();
    render(
      <ErrorState
        code="UPSTREAM_UNAVAILABLE"
        onUseSample={onUseSample}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /try with sample notes/i }),
    );

    expect(onUseSample).toHaveBeenCalledTimes(1);
  });

  it("has no WCAG 2.1 A/AA violations", async () => {
    const { container } = render(
      <ErrorState
        code="TIMEOUT"
        onRetry={vi.fn()}
        onUseSample={vi.fn()}
      />,
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it("counts down rate-limit retries and re-enables the retry button", () => {
    vi.useFakeTimers();
    const onRetry = vi.fn();

    render(
      <ErrorState
        code="RATE_LIMITED"
        retryAfterSeconds={2}
        onRetry={onRetry}
      />,
    );

    const retryButton = screen.getByRole("button", { name: /try again/i });
    expect(retryButton).toBeDisabled();
    expect(
      screen.getAllByText(/try again in 2 seconds/i).length,
    ).toBeGreaterThan(0);

    act(() => {
      vi.advanceTimersByTime(2_000);
    });

    expect(retryButton).toBeEnabled();
    expect(screen.getByText(/try again now/i)).toBeInTheDocument();

    fireEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
