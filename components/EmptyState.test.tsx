import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EmptyState } from "@/components/EmptyState";
import { axe } from "@/test-utils/axe";

describe("EmptyState", () => {
  it("invokes the sample notes action", () => {
    const onUseSample = vi.fn();
    render(<EmptyState onUseSample={onUseSample} />);

    fireEvent.click(
      screen.getByRole("button", { name: /try with sample notes/i }),
    );

    expect(onUseSample).toHaveBeenCalledTimes(1);
  });

  it("has no WCAG 2.1 A/AA violations", async () => {
    const { container } = render(<EmptyState onUseSample={vi.fn()} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
