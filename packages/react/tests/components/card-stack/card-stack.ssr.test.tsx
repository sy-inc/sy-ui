import {ssrSmoke} from "@sy-inc/testing/helpers";

import {CardStackFixture} from "./fixtures";

describe("CardStack SSR", () => {
  it("renders the pile in place before hydration", async () => {
    const {html} = await ssrSmoke(<CardStackFixture defaultIndex={1} />);

    expect(html).toContain('data-count="3"');
    expect(html).toMatch(
      /data-current="true"[^>]*data-testid="B"|data-testid="B"[^>]*data-current="true"/,
    );
  });
});
