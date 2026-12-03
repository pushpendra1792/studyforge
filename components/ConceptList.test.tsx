import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ConceptList } from "@/components/ConceptList";
import { MOCK_STUDY_PACK } from "@/lib/mock-study-pack";
import { axe } from "@/test-utils/axe";

describe("ConceptList", () => {
  it("renders every term and definition as a description list", () => {
    render(<ConceptList concepts={MOCK_STUDY_PACK.keyConcepts} />);

    expect(
      screen.getByRole("heading", { name: /key concepts/i }),
    ).toBeInTheDocument();

    for (const concept of MOCK_STUDY_PACK.keyConcepts) {
      expect(screen.getByText(concept.term)).toBeInTheDocument();
      expect(screen.getByText(concept.definition)).toBeInTheDocument();
    }
  });

  it("has no WCAG 2.1 A/AA violations", async () => {
    const { container } = render(
      <ConceptList concepts={MOCK_STUDY_PACK.keyConcepts} />,
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
