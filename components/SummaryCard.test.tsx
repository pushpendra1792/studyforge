import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SummaryCard } from "@/components/SummaryCard";
import { MOCK_STUDY_PACK } from "@/lib/mock-study-pack";
import { axe } from "@/test-utils/axe";

describe("SummaryCard", () => {
  it("renders the summary under a labelled heading", () => {
    render(<SummaryCard summary={MOCK_STUDY_PACK.summary} />);

    expect(
      screen.getByRole("heading", { name: /summary/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(MOCK_STUDY_PACK.summary)).toBeInTheDocument();
  });

  it("has no WCAG 2.1 A/AA violations", async () => {
    const { container } = render(
      <SummaryCard summary={MOCK_STUDY_PACK.summary} />,
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
