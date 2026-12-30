import {render} from "@sy-inc/testing/browser";
import {page, userEvent} from "vitest/browser";

import {ListView} from "@/components/list-view";

import "../../../../styles/dist/sy-inc.min.css";

describe("ListView (browser)", () => {
  it("renders the keyboard focus ring inside the row", async () => {
    await render(
      <ListView aria-label="Files">
        <ListView.Item id="alpha" textValue="Alpha">
          Alpha
        </ListView.Item>
        <ListView.Item id="beta" textValue="Beta">
          Beta
        </ListView.Item>
      </ListView>,
    );
    const row = page.getByRole("row", {name: "Alpha"});

    await userEvent.tab();

    await expect.element(row).toHaveFocus();
    const {outlineOffset, outlineStyle, outlineWidth} = getComputedStyle(row.element());

    expect({outlineOffset, outlineStyle, outlineWidth}).toEqual({
      outlineOffset: "-2px",
      outlineStyle: "solid",
      outlineWidth: "2px",
    });
  });
});
