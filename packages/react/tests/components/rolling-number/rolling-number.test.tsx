import {fireEvent, render} from "@sy-inc/testing/helpers";
import {createRef} from "react";
import {I18nProvider} from "react-aria-components/I18nProvider";

import {RollingNumber} from "@/components/rolling-number";

const root = () => document.querySelector<HTMLElement>('[data-slot="rolling-number"]')!;
const digits = () => [
  ...root().querySelectorAll<HTMLElement>('[data-slot="rolling-number-digit"]'),
];
const symbols = () =>
  [...root().querySelectorAll('[data-slot="rolling-number-symbol"]')].map(
    (symbol) => symbol.textContent,
  );
const wheelOf = (digit: HTMLElement) => digit.querySelector<HTMLElement>(".rolling-number__wheel")!;
const wheel = (digit: HTMLElement) => {
  const {style} = wheelOf(digit);

  return {
    from: Number(style.getPropertyValue("--rolling-number-from")),
    order: Number(style.getPropertyValue("--rolling-number-order")),
    position: Number(style.getPropertyValue("--rolling-number-position")),
  };
};
const positions = () => digits().map((digit) => wheel(digit).position);
const glyphs = (digit: HTMLElement) =>
  [...wheelOf(digit).children].map((glyph) => glyph.getAttribute("data-glyph")).join("");

describe("RollingNumber", () => {
  describe("format", () => {
    it.each([
      {expected: "7", formatOptions: undefined, value: 7},
      {expected: "09", formatOptions: {minimumIntegerDigits: 2}, value: 9},
      {expected: "1,289.50", formatOptions: {minimumFractionDigits: 2}, value: 1289.5},
      {expected: "-$12.00", formatOptions: {currency: "USD", style: "currency"}, value: -12},
      {expected: "NaN", formatOptions: undefined, value: Number.NaN},
    ] satisfies {expected: string; formatOptions?: Intl.NumberFormatOptions; value: number}[])(
      "renders $expected, once for screen readers and once for display",
      ({expected, formatOptions, value}) => {
        render(<RollingNumber formatOptions={formatOptions} value={value} />);

        const [accessible, ...visual] = root().children;

        expect(accessible).toHaveAttribute("data-slot", "rolling-number-accessible-text");
        expect(accessible).toHaveTextContent(expected);
        expect(visual.map((part) => part.textContent).join("")).toBe(expected);
        for (const part of visual) expect(part).toHaveAttribute("aria-hidden", "true");
      },
    );

    it("supports the separators and numerals of the locale", () => {
      const view = render(
        <I18nProvider locale="de-DE">
          <RollingNumber value={1234.5} />
        </I18nProvider>,
      );

      expect(symbols()).toEqual([".", ","]);
      view.rerender(
        <I18nProvider locale="ar-EG">
          <RollingNumber value={12} />
        </I18nProvider>,
      );
      expect(digits().map((digit) => digit.textContent)).toEqual(["١", "٢"]);
      expect(positions()).toEqual([1, 2]);
    });
  });

  describe("rolling", () => {
    it("rolls only the digits that change, and carries by one step", () => {
      const view = render(<RollingNumber value={129} />);

      expect(positions()).toEqual([1, 2, 9]);
      view.rerender(<RollingNumber value={130} />);
      expect(positions()).toEqual([1, 3, 10]);
      view.rerender(<RollingNumber value={129} />);
      expect(positions()).toEqual([1, 2, 9]);
    });

    it("follows the magnitude of negative numbers", () => {
      const view = render(<RollingNumber value={-5} />);

      view.rerender(<RollingNumber value={-6} />);
      expect(positions()).toEqual([6]);
    });

    it("keeps each place on its own wheel when the number gets longer or shorter", () => {
      const view = render(<RollingNumber value={99.5} />);
      const [tens, ones, tenths] = digits();

      view.rerender(<RollingNumber value={100.5} />);
      expect(digits().slice(1)).toEqual([tens, ones, tenths]);
      expect(wheel(digits()[0]!)).toMatchObject({from: 0, position: 1});
      view.rerender(<RollingNumber value={9.5} />);
      expect(digits()).toEqual([ones, tenths]);
    });

    it("holds only the digits it rolls through, and one once it stands still", () => {
      const view = render(<RollingNumber value={7} />);

      expect(glyphs(digits()[0]!)).toBe("7");
      view.rerender(<RollingNumber value={8} />);
      expect(glyphs(digits()[0]!)).toBe("78");
      view.rerender(<RollingNumber value={5} />);
      expect([...glyphs(digits()[0]!)].sort().join("")).toBe("5678");
      const element = wheelOf(digits()[0]!);

      element.getAnimations = () => [];
      fireEvent.transitionEnd(element);
      expect(glyphs(digits()[0]!)).toBe("5");
    });

    it("stays bounded and right when the number never stops changing", () => {
      const view = render(<RollingNumber value={0} />);

      for (let value = 0; value <= 1200; value += 9) {
        view.rerender(<RollingNumber value={value} />);
        const ones = digits().at(-1)!;

        expect(wheelOf(ones).childElementCount).toBeLessThanOrEqual(20);
        expect(wheel(ones).position).toBeLessThan(1100);
        // The current glyph comes last, on the slot where the wheel stops.
        const last = wheelOf(ones).lastElementChild as HTMLElement;

        expect(last).toHaveAttribute("data-glyph", String(value % 10));
        expect(Number(last.style.getPropertyValue("--rolling-number-slot"))).toBe(
          wheel(ones).position,
        );
      }
    });

    it("stays still on first render unless animateOnMount is set", () => {
      const view = render(<RollingNumber value={42} />);

      expect(digits().map(wheel)).toEqual([
        {from: 4, order: 0, position: 4},
        {from: 2, order: 1, position: 2},
      ]);
      view.unmount();
      const animated = render(<RollingNumber animateOnMount value={42} />);

      expect(digits().map(wheel)).toEqual([
        {from: -6, order: 0, position: 4},
        {from: -8, order: 1, position: 2},
      ]);
      // A later change must not wait for the first roll's stagger.
      animated.rerender(<RollingNumber animateOnMount value={43} />);
      expect(wheel(digits()[1]!)).toEqual({from: 3, order: 0, position: 3});
    });
  });

  describe("composition", () => {
    it("exposes the variant class, ref and custom class on the root", () => {
      const ref = createRef<HTMLSpanElement>();

      render(<RollingNumber ref={ref} className="custom" value={1} variant="boxed" />);
      expect(ref.current).toBe(root());
      expect(root()).toHaveClass("rolling-number", "rolling-number--boxed", "custom");
    });

    it("supports rendering each part with its own class", () => {
      render(
        <RollingNumber formatOptions={{minimumFractionDigits: 1}} value={12.5}>
          {(part) =>
            part.type === "digit" ? (
              <RollingNumber.Digit className={part.source === "fraction" ? "small" : "large"} />
            ) : (
              <RollingNumber.Symbol className="dot" />
            )
          }
        </RollingNumber>,
      );
      expect(digits().map((digit) => digit.classList.contains("large"))).toEqual([
        true,
        true,
        false,
      ]);
      expect(digits()[2]).toHaveClass("rolling-number__digit", "small");
      expect(digits()[2]).toHaveAttribute("data-source", "fraction");
      expect(root().querySelector(".dot")).toHaveTextContent(".");
    });

    it("supports drawing digits with a render function, by digit and not by locale numeral", () => {
      const drawn = (element: Element) =>
        [...element.querySelectorAll("img")].map((image) => image.getAttribute("src"));
      const number = (value: number) => (
        <I18nProvider locale="ar-EG">
          <RollingNumber value={value}>
            {() => (
              <RollingNumber.Digit>
                {(digit) => <img alt="" src={`/${digit}.png`} />}
              </RollingNumber.Digit>
            )}
          </RollingNumber>
        </I18nProvider>
      );
      const view = render(number(28));

      // One image sizes the digit, the other sits on the wheel.
      expect(digits().map(drawn)).toEqual([
        ["/2.png", "/2.png"],
        ["/8.png", "/8.png"],
      ]);
      view.rerender(number(20));
      expect(digits().map((digit) => drawn(wheelOf(digit)))).toEqual([
        ["/2.png"],
        ["/8.png", "/7.png", "/6.png", "/5.png", "/4.png", "/3.png", "/2.png", "/1.png", "/0.png"],
      ]);
      expect(root()).toHaveTextContent(/^٢٠$/);
      expect(root().querySelector("[data-glyph]")).toBeNull();
    });

    it("throws when a part is rendered outside the root", () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      expect(() => render(<RollingNumber.Digit />)).toThrow(/inside RollingNumber.Root/);
      expect(() => render(<RollingNumber.Symbol />)).toThrow(/inside RollingNumber.Root/);
      vi.restoreAllMocks();
    });
  });
});
