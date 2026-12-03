import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Header } from "@/components/Header";
import { axe } from "@/test-utils/axe";

describe("Header", () => {
  it("renders the skip link, brand link, and tagline", () => {
    render(<Header />);

    expect(
      screen.getByRole("link", { name: /skip to main content/i }),
    ).toHaveAttribute("href", "#main");
    expect(
      screen.getByRole("link", { name: /studyforge/i }),
    ).toHaveAttribute("href", "/");
    expect(
      screen.getByText(/study smarter, one pack at a time/i),
    ).toBeInTheDocument();
  });

  it("has no WCAG 2.1 A/AA violations", async () => {
    const { container } = render(<Header />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
