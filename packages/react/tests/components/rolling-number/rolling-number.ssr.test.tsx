import {ssrSmoke} from "@sy-inc/testing/helpers";

import {RollingNumber} from "@/components/rolling-number";

describe("RollingNumber SSR", () => {
  it("renders the final number before hydration", async () => {
    const {html} = await ssrSmoke(<RollingNumber animateOnMount value={1234} />);

    expect(html).toContain("1,234");
    expect(html).toContain('data-slot="rolling-number-digit"');
  });
});
