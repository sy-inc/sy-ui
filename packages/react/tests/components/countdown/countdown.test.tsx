import {act, cleanup, fireEvent, render, screen} from "@sy-inc/testing/helpers";
import {StrictMode, createRef} from "react";

import {Countdown} from "@/components/countdown";

const now = new Date("2026-09-05T00:00:00Z").getTime();
const readTime = () =>
  screen.getByRole("timer").querySelector('[data-slot="countdown-accessible-text"]')!.textContent;
const wheel = (digit: Element) => digit.querySelector<HTMLElement>(".rolling-number__wheel")!;
const read = (element: Element, name: string) =>
  Number((element as HTMLElement).style.getPropertyValue(`--rolling-number-${name}`));
/** Where a digit's wheel stands. */
const position = (digit: Element) => read(wheel(digit), "position");
/** The glyph the wheel shows once it stands still. */
const glyph = (digit: Element) =>
  [...wheel(digit).children]
    .filter((child) => read(child, "slot") === position(digit))
    .map((child) => child.getAttribute("data-glyph"))
    .join();

describe("Countdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("renders seven days and rolls across the day boundary without dropping units", () => {
    render(<Countdown endDate={now + 7 * 86400_000} />);
    expect(readTime()).toBe("7 days, 0 hours, 0 minutes, 0 seconds");
    expect(screen.getByRole("timer")).toHaveAttribute("aria-live", "off");
    act(() => vi.advanceTimersByTime(1000));
    expect(readTime()).toBe("6 days, 23 hours, 59 minutes, 59 seconds");
    expect(
      screen.getByRole("timer").querySelectorAll('[data-slot="countdown-segment"]'),
    ).toHaveLength(4);
  });

  it("supports Date and ISO deadlines and rounds partial seconds up", () => {
    const view = render(<Countdown endDate={new Date(now + 1500)} />);

    expect(readTime()).toBe("0 days, 0 hours, 0 minutes, 2 seconds");
    act(() => vi.advanceTimersByTime(500));
    expect(readTime()).toBe("0 days, 0 hours, 0 minutes, 1 seconds");
    view.rerender(<Countdown endDate={new Date(now + 2500).toISOString()} />);
    expect(readTime()).toBe("0 days, 0 hours, 0 minutes, 2 seconds");
  });

  it("recalculates against the deadline after a delayed tick and when the page resumes", () => {
    render(<Countdown endDate={now + 60_000} />);
    act(() => {
      vi.setSystemTime(now + 30_000);
      vi.advanceTimersByTime(1000);
    });
    expect(readTime()).toBe("0 days, 0 hours, 0 minutes, 29 seconds");
    act(() => {
      vi.setSystemTime(now + 58_000);
      fireEvent(document, new Event("visibilitychange"));
    });
    expect(readTime()).toBe("0 days, 0 hours, 0 minutes, 2 seconds");
  });

  it("calls the latest completion callback once and stops at zero", () => {
    const oldCallback = vi.fn();
    const callback = vi.fn();
    const view = render(<Countdown endDate={now + 2000} onComplete={oldCallback} />);

    view.rerender(<Countdown endDate={now + 2000} onComplete={callback} />);
    act(() => vi.advanceTimersByTime(5000));
    expect(callback).toHaveBeenCalledTimes(1);
    expect(oldCallback).not.toHaveBeenCalled();
    expect(readTime()).toBe("0 days, 0 hours, 0 minutes, 0 seconds");
    expect(screen.getByRole("timer")).toHaveAttribute("data-state", "complete");
    expect(vi.getTimerCount()).toBe(0);
    fireEvent(document, new Event("visibilitychange"));
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("calls completion once for an expired deadline in Strict Mode and supports a new deadline", () => {
    const callback = vi.fn();
    const view = render(
      <StrictMode>
        <Countdown completionContent="Finished" endDate={now - 1} onComplete={callback} />
      </StrictMode>,
    );

    expect(callback).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("timer")).toHaveTextContent("Finished");
    view.rerender(
      <StrictMode>
        <Countdown endDate={now + 1000} onComplete={callback} />
      </StrictMode>,
    );
    expect(screen.getByRole("timer")).toHaveAttribute("data-state", "running");
    act(() => vi.advanceTimersByTime(1000));
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it("cancels the old deadline when endDate changes", () => {
    const callback = vi.fn();
    const view = render(<Countdown endDate={now + 1000} onComplete={callback} />);

    view.rerender(<Countdown endDate={now + 60_000} onComplete={callback} />);
    act(() => vi.advanceTimersByTime(2000));
    expect(readTime()).toBe("0 days, 0 hours, 0 minutes, 58 seconds");
    expect(callback).not.toHaveBeenCalled();
  });

  it("renders placeholders for invalid deadlines without firing completion", () => {
    const callback = vi.fn();
    const view = render(<Countdown endDate={now + 1000} onComplete={callback} />);

    view.rerender(<Countdown endDate="invalid" onComplete={callback} />);
    expect(screen.getByRole("timer")).toHaveAttribute("data-state", "invalid");
    expect(readTime()).toBe("– days, – hours, – minutes, – seconds");
    act(() => vi.advanceTimersByTime(2000));
    expect(callback).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("exposes refs, slots, translated labels, and custom classes", () => {
    const ref = createRef<HTMLSpanElement>();

    render(
      <Countdown
        ref={ref}
        aria-label="剩余时间"
        className="custom"
        endDate={now + 1000}
        labels={{days: "天", hours: "时", minutes: "分", seconds: "秒"}}
        size="sm"
      />,
    );
    const timer = screen.getByRole("timer", {name: "剩余时间"});

    expect(ref.current).toBe(timer);
    expect(timer).toHaveClass("countdown", "countdown--sm", "custom");
    expect(timer).toHaveAttribute("data-slot", "countdown");
    expect(readTime()).toBe("0 天, 0 时, 0 分, 1 秒");
    for (const segment of timer.querySelectorAll('[data-slot="countdown-segment"]')) {
      expect(segment).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("rolls only the affected digits", () => {
    render(<Countdown endDate={now + 12_000} />);
    const digits = [
      ...screen.getByRole("timer").querySelectorAll('[data-slot="countdown-digit"]'),
    ].slice(6);
    const tens = position(digits[0]!);

    expect(digits.map(glyph)).toEqual(["1", "2"]);
    act(() => vi.advanceTimersByTime(1000));
    expect(digits.map(glyph)).toEqual(["1", "1"]);
    expect(position(digits[0]!)).toBe(tens);
  });

  it("wraps from 00:00:00 to 23:59:59 in one step per digit", () => {
    render(<Countdown endDate={now + 86400_000} />);
    const digits = [
      ...screen.getByRole("timer").querySelectorAll('[data-slot="countdown-digit"]'),
    ].slice(2);

    expect(digits.map(position)).toEqual([0, 0, 0, 0, 0, 0]);
    act(() => vi.advanceTimersByTime(1000));
    expect(digits.map((digit) => digit.querySelector("span")!.textContent)).toEqual([..."235959"]);
    expect(digits.map((digit) => Math.abs(position(digit)))).toEqual([1, 1, 1, 1, 1, 1]);
    expect(digits.map(glyph)).toEqual([..."235959"]);
  });

  it("rolls a single step however far the clock jumps", () => {
    render(<Countdown endDate={now + 15 * 3600_000} />);
    const ones = screen.getByRole("timer").querySelectorAll('[data-slot="countdown-digit"]')[3]!;
    const start = position(ones);

    act(() => {
      vi.setSystemTime(now + 11 * 3600_000);
      fireEvent(document, new Event("visibilitychange"));
    });
    expect(Math.abs(position(ones) - start)).toBe(1);
    expect(glyph(ones)).toBe("4");
  });

  it("cleans up scheduled ticks and visibility listeners on unmount", () => {
    const callback = vi.fn();
    const view = render(<Countdown endDate={now + 1000} onComplete={callback} />);

    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
    act(() => {
      vi.advanceTimersByTime(2000);
      fireEvent(document, new Event("visibilitychange"));
    });
    expect(callback).not.toHaveBeenCalled();
  });

  it("supports composing a subset of the units in any order with custom parts", () => {
    render(
      <Countdown endDate={now + 3_661_000}>
        <Countdown.Segment unit="minutes">
          <Countdown.Value />
          <Countdown.Label>min</Countdown.Label>
        </Countdown.Segment>
        <span data-testid="separator">:</span>
        <Countdown.Segment unit="hours" />
      </Countdown>,
    );
    const timer = screen.getByRole("timer");
    const segments = timer.querySelectorAll('[data-slot="countdown-segment"]');

    expect(segments).toHaveLength(2);
    expect(segments[0]).toHaveAttribute("data-unit", "minutes");
    expect(segments[1]).toHaveAttribute("data-unit", "hours");
    expect(segments[0]).toHaveTextContent("01min");
    expect(segments[1]).toHaveTextContent("01hours");
    expect(timer.querySelector('[data-slot="countdown-accessible-text"]')).toBeNull();
    expect(screen.getByTestId("separator")).toBeInTheDocument();

    const minutes = [...segments[0]!.querySelectorAll('[data-slot="countdown-digit"]')];

    expect(minutes.map(glyph)).toEqual(["0", "1"]);
    // 1h 1m 1s -> 1h 0m 59s, so only the minutes units digit rolls.
    act(() => vi.advanceTimersByTime(2000));
    expect(minutes.map(glyph)).toEqual(["0", "0"]);
  });

  it("throws when a part is rendered outside its owner", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Countdown.Segment unit="days" />)).toThrow(/inside Countdown.Root/);
    expect(() =>
      render(
        <Countdown endDate={now + 1000}>
          <Countdown.Value />
        </Countdown>,
      ),
    ).toThrow(/inside Countdown.Segment/);
  });
});
