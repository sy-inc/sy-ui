import {render} from "@sy-inc/testing/browser";
import {page, userEvent} from "vitest/browser";

import {Accordion} from "@/components/accordion";

import "../../../../styles/dist/sy-inc.min.css";

const renderAccordion = (variant: "default" | "surface") =>
  render(
    <Accordion variant={variant}>
      {["First", "Second"].map((title) => (
        <Accordion.Item key={title} id={title}>
          <Accordion.Heading>
            <Accordion.Trigger>{title}</Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Panel>
            <Accordion.Body>{title} body</Accordion.Body>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>,
  );

const triggerStyle = (name: string) => getComputedStyle(page.getByRole("button", {name}).element());

describe("Accordion (browser)", () => {
  it.each(["default", "surface"] as const)(
    "renders the keyboard focus ring inside the %s row",
    async (variant) => {
      await renderAccordion(variant);

      await userEvent.tab();

      await expect.element(page.getByRole("button", {name: "First"})).toHaveFocus();
      const {boxShadow, outlineOffset, outlineStyle, outlineWidth} = triggerStyle("First");

      expect({boxShadow, outlineOffset, outlineStyle, outlineWidth}).toEqual({
        boxShadow: "none",
        outlineOffset: "-2px",
        outlineStyle: "solid",
        outlineWidth: "2px",
      });

      // The item separator runs along the row's last pixel and must not cover the ring.
      const trigger = page.getByRole("button", {name: "First"}).element();
      const {bottom, left, width} = trigger.getBoundingClientRect();

      expect(document.elementFromPoint(left + width / 2, bottom - 0.5)).toBe(trigger);
    },
  );

  it("renders no focus ring when a keyboard-focused row is opened with the mouse", async () => {
    await renderAccordion("surface");
    const trigger = page.getByRole("button", {name: "First"});

    await userEvent.tab();
    await expect.element(trigger).toHaveAttribute("data-focus-visible", "true");
    await userEvent.click(trigger);

    await expect.element(trigger).toHaveAttribute("aria-expanded", "true");
    await expect.element(trigger).not.toHaveAttribute("data-focus-visible");
    expect(triggerStyle("First").outlineStyle).toBe("none");
  });
});
