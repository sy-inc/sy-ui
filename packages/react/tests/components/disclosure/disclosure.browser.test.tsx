import {render} from "@sy-inc/testing/browser";
import {page, userEvent} from "vitest/browser";

import {Disclosure} from "@/components/disclosure";

import "../../../../styles/dist/sy-inc.min.css";

describe("Disclosure (browser)", () => {
  it("renders no focus ring when a keyboard-focused trigger is opened with the mouse", async () => {
    await render(
      <Disclosure>
        <Disclosure.Heading>
          <Disclosure.Trigger>Details</Disclosure.Trigger>
        </Disclosure.Heading>
        <Disclosure.Content>
          <Disclosure.Body>Body</Disclosure.Body>
        </Disclosure.Content>
      </Disclosure>,
    );
    const trigger = page.getByRole("button", {name: "Details"});

    await userEvent.tab();
    await expect.element(trigger).toHaveAttribute("data-focus-visible", "true");
    await userEvent.click(trigger);

    await expect.element(trigger).toHaveAttribute("aria-expanded", "true");
    await expect.element(trigger).not.toHaveAttribute("data-focus-visible");
    expect(getComputedStyle(trigger.element()).outlineStyle).toBe("none");
  });
});
