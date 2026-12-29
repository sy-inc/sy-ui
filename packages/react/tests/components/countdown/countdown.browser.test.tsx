import {render} from "@sy-inc/testing/browser";
import {cdp, page} from "vitest/browser";

import {Countdown} from "@/components/countdown";

import "../../../../styles/dist/sy-inc.min.css";

const media = () =>
  cdp() as {
    send: (method: string, params: {features: {name: string; value: string}[]}) => Promise<void>;
  };

const digits = () => [...document.querySelectorAll<HTMLElement>('[data-slot="countdown-digit"]')];
const roll = (digit: HTMLElement) =>
  digit.querySelector(".rolling-number__wheel")!.getAnimations()[0];

/** Offset of the nearest such glyph from the digit's window, in window heights. Negative is above. */
const offset = (digit: HTMLElement, glyph: string) => {
  const box = digit.getBoundingClientRect();

  return [...digit.querySelectorAll(`[data-glyph="${glyph}"]`)]
    .map((element) => (element.getBoundingClientRect().top - box.top) / box.height)
    .reduce((nearest, next) => (Math.abs(next) < Math.abs(nearest) ? next : nearest));
};

describe("Countdown (browser)", () => {
  afterEach(async () => {
    vi.restoreAllMocks();
    await media().send("Emulation.setEmulatedMedia", {features: []});
  });

  it("supports a slow start, rapid midpoint, and opaque digits rolling down over one second", async () => {
    const now = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now);

    await render(<Countdown endDate={now + 12_000} />);
    const seconds = digits()[7]!;

    expect(offset(seconds, "2")).toBeCloseTo(0, 3);
    clock.mockReturnValue(now + 1000);
    document.dispatchEvent(new Event("visibilitychange"));
    await expect
      .element(page.getByRole("timer"))
      .toMatchTextContent("0 days, 0 hours, 0 minutes, 11 seconds");
    const animation = roll(seconds)!;

    expect(animation.effect!.getTiming().duration).toBe(1000);
    animation.pause();

    for (const [time, minimum, maximum] of [
      [300, 0.04, 0.06],
      [500, 0.49, 0.51],
      [700, 0.94, 0.96],
    ] as const) {
      animation.currentTime = time;
      const travel = offset(seconds, "2");

      expect(travel).toBeGreaterThan(minimum);
      expect(travel).toBeLessThan(maximum);
      expect(offset(seconds, "1")).toBeCloseTo(travel - 1, 3);
      expect(getComputedStyle(seconds.querySelector('[data-glyph="1"]')!).opacity).toBe("1");
    }
  });

  it("clips the wheel and preserves layout across a day boundary", async () => {
    const now = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now);

    await render(<Countdown endDate={now + 7 * 86400_000} size="lg" />);
    const root = page.getByRole("timer");
    const {height, width} = root.element().getBoundingClientRect();

    expect(getComputedStyle(digits()[0]!).overflow).toBe("clip");
    expect(digits()[0]!.getBoundingClientRect().height).toBeGreaterThan(0);
    clock.mockReturnValue(now + 1000);
    document.dispatchEvent(new Event("visibilitychange"));
    await expect.element(root).toMatchTextContent("6 days, 23 hours, 59 minutes, 59 seconds");
    expect(roll(digits()[0]!)).toBeUndefined();
    // From 00:00:00 to 23:59:59 every digit takes a single step, like every other second.
    for (const [index, glyph] of [
      [2, "2"],
      [3, "3"],
      [6, "5"],
      [7, "9"],
    ] as const) {
      const animation = roll(digits()[index]!)!;

      animation.pause();
      animation.currentTime = 500;
      expect(offset(digits()[index]!, "0")).toBeCloseTo(0.5, 1);
      expect(offset(digits()[index]!, glyph)).toBeCloseTo(-0.5, 1);
      animation.finish();
      expect(offset(digits()[index]!, glyph)).toBeCloseTo(0, 3);
    }
    expect(root.element().getBoundingClientRect().width).toBeCloseTo(width, 0);
    expect(root.element().getBoundingClientRect().height).toBeCloseTo(height, 0);
  });

  it("shows the new digit at once with reduced motion", async () => {
    const now = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now);

    await media().send("Emulation.setEmulatedMedia", {
      features: [{name: "prefers-reduced-motion", value: "reduce"}],
    });
    await render(<Countdown endDate={now + 12_000} />);
    const seconds = digits()[7]!;

    expect(offset(seconds, "2")).toBeCloseTo(0, 3);
    clock.mockReturnValue(now + 1000);
    document.dispatchEvent(new Event("visibilitychange"));
    await expect
      .element(page.getByRole("timer"))
      .toMatchTextContent("0 days, 0 hours, 0 minutes, 11 seconds");
    expect(roll(seconds)).toBeUndefined();
    expect(offset(seconds, "1")).toBeCloseTo(0, 3);
  });
});
