import {render} from "@sy-inc/testing/browser";
import {cdp} from "vitest/browser";

import {RollingNumber} from "@/components/rolling-number";

import "../../../../styles/dist/sy-inc.min.css";

const media = (features: {name: string; value: string}[]) =>
  (cdp() as {send: (method: string, params: object) => Promise<void>}).send(
    "Emulation.setEmulatedMedia",
    {features},
  );

const digits = () => [
  ...document.querySelectorAll<HTMLElement>('[data-slot="rolling-number-digit"]'),
];
const wheel = (digit: HTMLElement) => digit.querySelector<HTMLElement>(".rolling-number__wheel")!;
const roll = (digit: HTMLElement) => wheel(digit).getAnimations()[0];

/** Glyphs inside the digit's window, with their offset in window heights. Negative is above. */
const visible = (digit: HTMLElement) => {
  const box = digit.getBoundingClientRect();

  return Object.fromEntries(
    [...digit.querySelectorAll<HTMLElement>(".rolling-number__glyph")]
      .map((glyph) => [
        glyph.dataset["glyph"] ?? glyph.textContent,
        (glyph.getBoundingClientRect().top - box.top) / box.height,
      ])
      .filter(([, offset]) => Math.abs(offset as number) < 0.99),
  ) as Record<string, number>;
};

const pauseAt = (digit: HTMLElement, progress: number) => {
  const animation = roll(digit)!;

  animation.pause();
  animation.effect!.updateTiming({delay: 0, easing: "linear"});
  animation.currentTime = progress * Number(animation.effect!.getTiming().duration);
};

describe("RollingNumber (browser)", () => {
  afterEach(() => media([]));

  it("rolls down from 9 to 0 in one step while the unchanged digit stays put", async () => {
    const view = await render(<RollingNumber value={19} />);

    expect(digits().map(visible)).toEqual([{1: 0}, {9: 0}]);
    expect(digits().map(roll)).toEqual([undefined, undefined]);
    await view.rerender(<RollingNumber value={20} />);
    const ones = digits()[1]!;

    // Browsers run transforms off the main thread; most other properties they cannot.
    expect((roll(ones) as CSSTransition).transitionProperty).toBe("transform");
    expect(roll(ones)!.effect!.getTiming().duration).toBe(900);
    pauseAt(ones, 0.5);
    const glyphs = visible(ones);

    expect(Object.keys(glyphs).sort()).toEqual(["0", "9"]);
    expect(glyphs["9"]).toBeGreaterThan(0);
    expect(glyphs["0"]).toBeLessThan(0);
    roll(ones)!.finish();
    expect(visible(ones)).toEqual({0: 0});
    await expect.poll(() => wheel(ones).childElementCount).toBe(1);
    expect(visible(ones)).toEqual({0: 0});
  });

  it("keeps the outgoing digit when the value changes just as a roll ends", async () => {
    const view = await render(<RollingNumber value={1} />);
    const digit = digits()[0]!;

    expect(visible(digit)).toEqual({1: 0});
    await view.rerender(<RollingNumber value={2} />);
    await view.rerender(<RollingNumber value={3} />);
    wheel(digit).dispatchEvent(new TransitionEvent("transitionend", {bubbles: true}));
    await new Promise(requestAnimationFrame);
    expect(wheel(digit).childElementCount).toBe(3);
    await expect.poll(() => visible(digit), {timeout: 3000}).toEqual({3: 0});
  });

  it("rolls on without a jump when the wheel is replaced after a long run", async () => {
    const view = await render(<RollingNumber value={0} />);
    const first = wheel(digits()[0]!);

    for (let value = 0; value < 1197; value += 9) {
      await view.rerender(<RollingNumber value={value} />);
    }
    // A wheel that was never painted has nothing to roll from.
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    await view.rerender(<RollingNumber value={1197} />);
    const ones = digits().at(-1)!;

    expect(wheel(ones)).not.toBe(first);
    expect(roll(ones)).toBeDefined();
    await expect
      .poll(() => digits().map(visible), {timeout: 3000})
      .toEqual([{1: 0}, {1: 0}, {9: 0}, {7: 0}]);
  });

  it("continues from where the wheel is when the value changes mid-roll", async () => {
    const view = await render(<RollingNumber value={1} />);
    const position = () => {
      const element = wheel(digits()[0]!);

      return new DOMMatrix(getComputedStyle(element).transform).f / element.offsetHeight;
    };

    await view.rerender(<RollingNumber value={8} />);
    await expect.poll(position).toBeGreaterThan(2);
    const before = position();

    await view.rerender(<RollingNumber value={3} />);
    expect(position()).toBeGreaterThan(before - 1);
    await expect.poll(() => visible(digits()[0]!), {timeout: 3000}).toEqual({3: 0});
  });

  it("rolls on first appearance with animateOnMount, later digits later", async () => {
    await render(<RollingNumber animateOnMount value={77} />);
    const delays = digits().map((digit) => roll(digit)!.effect!.getTiming().delay);

    expect(delays).toEqual([0, 60]);
    await expect.poll(() => digits().map(visible), {timeout: 3000}).toEqual([{7: 0}, {7: 0}]);
  });

  it("rolls drawn digits, sized by what is drawn", async () => {
    const number = (value: number) => (
      <RollingNumber value={value}>
        {() => (
          <RollingNumber.Digit>
            {(digit) => <span style={{display: "block", height: 80, width: 60}}>{digit}</span>}
          </RollingNumber.Digit>
        )}
      </RollingNumber>
    );
    const view = await render(number(19));

    for (const digit of digits()) {
      expect(digit.getBoundingClientRect()).toMatchObject({height: 80, width: 60});
    }
    await view.rerender(number(20));
    const ones = digits()[1]!;

    pauseAt(ones, 0.5);
    expect(Object.keys(visible(ones)).sort()).toEqual(["0", "9"]);
    roll(ones)!.finish();
    await expect.poll(() => digits().map(visible), {timeout: 3000}).toEqual([{2: 0}, {0: 0}]);
  });

  it("supports pace and direction from an ancestor", async () => {
    const style = {"--rolling-number-direction": -1, "--rolling-number-duration": "2s"};
    const view = await render(
      <div style={style as React.CSSProperties}>
        <RollingNumber value={1} />
      </div>,
    );

    expect(visible(digits()[0]!)).toEqual({1: 0});
    await view.rerender(
      <div style={style as React.CSSProperties}>
        <RollingNumber value={2} />
      </div>,
    );
    const digit = digits()[0]!;

    expect(roll(digit)!.effect!.getTiming().duration).toBe(2000);
    pauseAt(digit, 0.5);
    expect(visible(digit)["1"]).toBeLessThan(0);
    expect(visible(digit)["2"]).toBeGreaterThan(0);
  });

  it("shows the new number at once with reduced motion", async () => {
    await media([{name: "prefers-reduced-motion", value: "reduce"}]);
    const view = await render(<RollingNumber animateOnMount value={50} />);

    expect(digits().map(visible)).toEqual([{5: 0}, {0: 0}]);
    await view.rerender(<RollingNumber animateOnMount value={77} />);
    expect(digits().map(visible)).toEqual([{7: 0}, {7: 0}]);
    expect(digits().map(roll)).toEqual([undefined, undefined]);
  });

  it.each(["plain", "boxed"] as const)(
    "sits on the baseline of the surrounding text (%s)",
    async (variant) => {
      await render(
        <p style={{fontSize: 32}}>
          <span data-testid="text">0</span>
          <RollingNumber value={0} variant={variant} />
        </p>,
      );
      // A zero-height inline-block sits exactly on the baseline of its line.
      const baseline = (parent: Element) => {
        const probe = document.createElement("span");

        probe.style.cssText = "display:inline-block;width:0;height:0";
        parent.append(probe);
        const {bottom} = probe.getBoundingClientRect();

        probe.remove();

        return bottom;
      };

      expect(baseline(document.querySelector(".rolling-number__character")!)).toBeCloseTo(
        baseline(document.querySelector('[data-testid="text"]')!),
        0,
      );
    },
  );
});
