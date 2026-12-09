import {render} from "@sy-inc/testing/browser";
import {page} from "vitest/browser";

import {InputGroup} from "@/components/input-group";

import "../../../../styles/dist/sy-inc.min.css";

describe("InputGroup (browser)", () => {
  it("renders the group focus ring for a composed input but not for a prefix control", async () => {
    // The ring transitions in, so settle it to read a steady-state box-shadow.
    const style = document.createElement("style");

    style.textContent = "*, *::before, *::after { transition: none !important; }";
    document.head.append(style);
    onTestFinished(() => style.remove());

    await render(
      <InputGroup data-testid="group">
        <InputGroup.Prefix>
          <button type="button">Unit</button>
        </InputGroup.Prefix>
        <input aria-label="Amount" />
      </InputGroup>,
    );
    const ring = () => getComputedStyle(page.getByTestId("group").element()).boxShadow;
    const unringed = ring();

    await page.getByRole("textbox", {name: "Amount"}).click();
    expect(ring()).not.toBe(unringed);

    page.getByRole("button", {name: "Unit"}).element().focus();
    expect(ring()).toBe(unringed);
  });
});
