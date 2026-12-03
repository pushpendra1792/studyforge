import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Home from "@/app/page";
import { MOCK_STUDY_PACK } from "@/lib/mock-study-pack";
import { axe } from "@/test-utils/axe";

const NOTES =
  "Photosynthesis converts light energy into chemical energy inside plants.";

async function enterNotes(
  user: ReturnType<typeof userEvent.setup>,
): Promise<void> {
  const textarea = screen.getByRole("textbox", {
    name: /study notes or topic/i,
  });
  await user.clear(textarea);
  await user.type(textarea, NOTES);
}

function submitButton(): HTMLElement {
  return screen.getByRole("button", { name: /generate study pack/i });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Home page integration", () => {
  it("renders idle, then loading, then the study pack", async () => {
    const user = userEvent.setup();
    let resolveFetch: ((response: Response) => void) | undefined;

    const fetchMock = vi.fn<typeof fetch>().mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<Home />);

    expect(
      screen.getByText(/your study pack will appear here/i),
    ).toBeInTheDocument();

    await enterNotes(user);
    await user.click(submitButton());

    expect(
      screen.getByText(/building your study pack/i),
    ).toBeInTheDocument();

    await act(async () => {
      resolveFetch?.(Response.json(MOCK_STUDY_PACK));
    });

    expect(
      await screen.findByText(MOCK_STUDY_PACK.summary),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /key concepts/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /check your understanding/i }),
    ).toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/generate");
    expect(init?.method).toBe("POST");
  });

  it("shows an error and succeeds after retrying", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        Response.json(
          {
            error: {
              code: "UPSTREAM_UNAVAILABLE",
              message: "The AI service is temporarily unavailable.",
            },
          },
          { status: 502 },
        ),
      )
      .mockResolvedValueOnce(Response.json(MOCK_STUDY_PACK));
    vi.stubGlobal("fetch", fetchMock);

    render(<Home />);

    await enterNotes(user);
    await user.click(submitButton());

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/temporarily unavailable/i);

    await user.click(screen.getByRole("button", { name: /try again/i }));

    expect(
      await screen.findByText(MOCK_STUDY_PACK.summary),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shows a 429 countdown and re-enables retry", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(
        Response.json(
          {
            error: {
              code: "RATE_LIMITED",
              message: "You have made several requests in a short time.",
            },
          },
          { status: 429, headers: { "retry-after": "1" } },
        ),
      ),
    );

    render(<Home />);

    await enterNotes(user);
    await user.click(submitButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /several requests/i,
    );
    expect(
      screen.getAllByText(/try again in 1 second/i).length,
    ).toBeGreaterThan(0);

    const retry = screen.getByRole("button", { name: /try again/i });
    expect(retry).toBeDisabled();

    expect(
      await screen.findByText(/try again now/i, undefined, { timeout: 4_000 }),
    ).toBeInTheDocument();
    expect(retry).toBeEnabled();
  });
});

describe("Home page accessibility", () => {
  it("has no WCAG 2.1 A/AA violations while idle", async () => {
    const { container } = render(<Home />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no WCAG 2.1 A/AA violations after a successful response", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(Response.json(MOCK_STUDY_PACK)),
    );

    const { container } = render(<Home />);

    await enterNotes(user);
    await user.click(submitButton());
    await screen.findByText(MOCK_STUDY_PACK.summary);

    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no WCAG 2.1 A/AA violations in the error state", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(
        Response.json(
          {
            error: {
              code: "UPSTREAM_UNAVAILABLE",
              message: "The AI service is temporarily unavailable.",
            },
          },
          { status: 502 },
        ),
      ),
    );

    const { container } = render(<Home />);

    await enterNotes(user);
    await user.click(submitButton());
    await screen.findByRole("alert");

    expect(await axe(container)).toHaveNoViolations();
  });
});
