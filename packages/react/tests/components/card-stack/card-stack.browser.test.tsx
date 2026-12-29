import type {Locator} from "vitest/browser";

import {render} from "@sy-inc/testing/browser";
import {page, userEvent} from "vitest/browser";

import "../../../../styles/dist/sy-inc.min.css";

import {CardStackFixture} from "./fixtures";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const card = (name: string) => page.getByTestId(name).element() as HTMLElement;
const box = (name: string) => card(name).firstElementChild!.getBoundingClientRect();
const topCard = () =>
  document.querySelector<HTMLElement>('[data-slot="card-stack-item"][data-current]')!.dataset[
    "testid"
  ];
const settled = () =>
  expect
    .poll(() =>
      [...document.querySelectorAll('[data-slot="card-stack-item"]')].flatMap((item) =>
        item.getAnimations(),
      ),
    )
    .toEqual([]);

type DragOptions = {
  button?: number;
  /** ms between moves. */
  gap?: number;
  /** ms held still before letting go. */
  hold?: number;
  pointerType?: "mouse" | "touch";
  release?: boolean;
  steps?: number;
};

/** Events carry their own timestamps, so a busy machine cannot turn a flick into a slow drag. */
const drag = async (
  target: Element,
  distance: number,
  {
    button = 0,
    gap = 16,
    hold = 0,
    pointerType = "mouse",
    release = true,
    steps = 6,
  }: DragOptions = {},
) => {
  const fire = (type: string, offset: number, elapsed: number) => {
    const event = new PointerEvent(type, {
      bubbles: true,
      button: type === "pointermove" ? -1 : button,
      buttons: type === "pointerup" ? 0 : button === 2 ? 2 : 1,
      cancelable: true,
      clientX: 200 + offset,
      isPrimary: true,
      pointerId: 7,
      pointerType,
    });

    Object.defineProperty(event, "timeStamp", {value: 1000 + elapsed});
    target.dispatchEvent(event);
  };

  // A card that was never laid out has nothing to transition from.
  target.getBoundingClientRect();
  fire("pointerdown", 0, 0);
  for (let step = 1; step <= steps; step++)
    fire("pointermove", (distance * step) / steps, gap * step);
  if (release) fire("pointerup", distance, gap * steps + hold);
  // React commits in a microtask after the event.
  await Promise.resolve();
};

/** Real mouse input: pointer capture, native dragging, and the click after a drag all happen. */
const dragWithMouse = (source: Locator, target: Locator) =>
  userEvent.dragAndDrop(source, target, {
    sourcePosition: {x: source.element().getBoundingClientRect().width - 5, y: 5},
    targetPosition: {x: 5, y: 5},
  });

describe("CardStack (browser)", () => {
  it("sizes the pile to its tallest card and lines the top card up at the bottom", async () => {
    const view = await render(<CardStackFixture count={3} index={0} />);
    const content = document.querySelector('[data-slot="card-stack-content"]')!;
    const height = content.getBoundingClientRect().height;

    expect(height).toBe(200);
    expect(box("A").bottom).toBe(content.getBoundingClientRect().bottom);
    await view.rerender(<CardStackFixture count={3} index={2} />);
    await settled();
    expect(content.getBoundingClientRect().height).toBe(height);
    expect(box("C").bottom).toBeCloseTo(content.getBoundingClientRect().bottom, 1);
  });

  it("shows three cards at most", async () => {
    await render(<CardStackFixture count={5} />);

    expect(["A", "B", "C", "D", "E"].map((name) => getComputedStyle(card(name)).opacity)).toEqual([
      "1",
      "1",
      "1",
      "0",
      "0",
    ]);
  });

  it.each([
    ["left", -120],
    ["right", 120],
  ])("throws the top card once when dragged %s", async (direction, distance) => {
    const onIndexChange = vi.fn();

    await render(<CardStackFixture onIndexChange={onIndexChange} />);
    await drag(page.getByAltText("Card A").element(), distance);

    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(1);
    expect(card("A").dataset["exiting"]).toBe(direction);
    // Above the new top card until it is out of the way.
    expect(Number(getComputedStyle(card("A")).zIndex)).toBeGreaterThan(
      Number(getComputedStyle(card("B")).zIndex),
    );
    await expect.poll(() => card("A").dataset["exiting"]).toBeUndefined();
    expect(Number(getComputedStyle(card("A")).zIndex)).toBeLessThan(
      Number(getComputedStyle(card("B")).zIndex),
    );
  });

  it("follows the pointer and turns the next card upright", async () => {
    await render(<CardStackFixture />);
    const start = box("A").x + box("A").width / 2;
    const angle = () => parseFloat(getComputedStyle(card("B")).rotate);

    expect(angle()).toBe(9);
    await drag(page.getByAltText("Card A").element(), -80, {release: false});
    expect(box("A").x + box("A").width / 2 - start).toBeCloseTo(-80, 0);
    expect(angle()).toBeCloseTo(4.5, 1);
  });

  it("springs back when let go too early", async () => {
    const onIndexChange = vi.fn();

    await render(<CardStackFixture onIndexChange={onIndexChange} />);
    const start = box("A").x;

    await drag(page.getByAltText("Card A").element(), -40, {gap: 40});
    await settled();
    expect(box("A").x).toBeCloseTo(start, 1);

    // Quick, but stopped before letting go.
    await drag(page.getByAltText("Card A").element(), -45, {gap: 8, hold: 200, steps: 3});
    await settled();
    expect(box("A").x).toBeCloseTo(start, 1);
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it("throws on a short flick", async () => {
    const onIndexChange = vi.fn();

    await render(<CardStackFixture onIndexChange={onIndexChange} />);
    await drag(page.getByAltText("Card A").element(), -45, {gap: 8, steps: 3});
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(1);
  });

  it("ignores the secondary mouse button", async () => {
    await render(<CardStackFixture />);
    const start = box("A").x;

    await drag(page.getByAltText("Card A").element(), -120, {button: 2, release: false});
    expect(box("A").x).toBe(start);
    expect(topCard()).toBe("A");
  });

  it("opens a link on click but not at the end of a drag", async () => {
    window.location.hash = "";
    await render(<CardStackFixture />);

    await dragWithMouse(page.getByRole("link", {name: "Open A"}), page.getByAltText("Card A"));
    await expect.poll(topCard).toBe("B");
    expect(window.location.hash).toBe("");

    await settled();
    await userEvent.click(page.getByRole("link", {name: "Open B"}));
    expect(window.location.hash).toBe("#B");
    expect(topCard()).toBe("B");
    window.location.hash = "";
  });

  it("drags an image instead of starting a native drag", async () => {
    const onIndexChange = vi.fn();

    await render(<CardStackFixture onIndexChange={onIndexChange} />);
    const image = page.getByAltText("Card A");

    await dragWithMouse(image, image);
    // Once: the click the browser sends after the drag does not throw a second card.
    await expect.poll(() => onIndexChange.mock.calls).toEqual([[1]]);
  });

  it("shows a focus ring that neither the cards nor a clipping container can hide", async () => {
    await render(<CardStackFixture />);
    await userEvent.tab();

    const trigger = page.getByRole("button", {name: "Next card"}).element();
    const {outlineOffset, outlineStyle, zIndex} = getComputedStyle(trigger);

    expect(document.activeElement).toBe(trigger);
    expect(outlineStyle).toBe("solid");
    expect(parseFloat(outlineOffset)).toBeLessThan(0);
    expect(Number(zIndex)).toBeGreaterThan(Number(getComputedStyle(card("A")).zIndex));
  });

  it("supports a touch swipe followed by the keyboard", async () => {
    await render(<CardStackFixture />);
    const image = page.getByAltText("Card A").element();

    await drag(image, -80, {pointerType: "touch", release: false});
    // Taking over the capture that touch gives the pressed image must not end the drag.
    image.dispatchEvent(new PointerEvent("lostpointercapture", {bubbles: true, pointerId: 7}));
    image.dispatchEvent(new PointerEvent("pointerup", {bubbles: true, clientX: 80, pointerId: 7}));
    await expect.poll(topCard).toBe("B");

    // No click follows a touch drag, so nothing may be left waiting to swallow the next one.
    (page.getByRole("button", {name: "Next card"}).element() as HTMLElement).focus();
    await userEvent.keyboard("{Enter}");
    expect(topCard()).toBe("C");
  });

  it("puts the card back when the browser takes the gesture over", async () => {
    await render(<CardStackFixture />);
    const image = page.getByAltText("Card A").element();
    const start = box("A").x;

    await drag(image, -120, {pointerType: "touch", release: false});
    image.dispatchEvent(new PointerEvent("pointercancel", {bubbles: true, pointerId: 7}));
    await settled();
    expect(topCard()).toBe("A");
    expect(box("A").x).toBeCloseTo(start, 1);
  });

  it("lands every card when throws overlap", async () => {
    await render(<CardStackFixture count={2} />);

    await drag(page.getByAltText("Card A").element(), -120);
    await drag(page.getByAltText("Card B").element(), 120);
    expect(topCard()).toBe("A");
    await expect.poll(() => document.querySelector("[data-exiting]")).toBeNull();
    await settled();
    expect(getComputedStyle(card("B")).rotate).toBe("7deg");
  });

  it("lands a card that was hidden in the air", async () => {
    await render(
      <div data-testid="host">
        <CardStackFixture />
      </div>,
    );

    await drag(page.getByAltText("Card A").element(), -120);
    expect(card("A").dataset["exiting"]).toBe("left");
    // Hiding cancels the running transitions instead of finishing them.
    card("host").style.display = "none";
    await expect.poll(() => card("A").getAnimations()).toEqual([]);
    card("host").style.display = "";
    await expect.poll(() => card("A").dataset["exiting"]).toBeUndefined();
  });

  it("swaps cards in place with reduced motion", async () => {
    await render(
      <div data-reduce-motion="true">
        <CardStackFixture />
      </div>,
    );
    const start = box("A").x;
    let furthest = 0;
    let isWatching = true;
    const watch = () => {
      furthest = Math.max(furthest, Math.abs(box("A").x - start));
      if (isWatching) requestAnimationFrame(watch);
    };

    watch();
    await userEvent.click(page.getByAltText("Card A"));
    await sleep(100);
    isWatching = false;
    expect(topCard()).toBe("B");
    expect(card("A").dataset["exiting"]).toBeUndefined();
    // Its place at the bottom is 36px to the side; a flight would take it 192px away.
    expect(furthest).toBeLessThan(80);
  });
});
