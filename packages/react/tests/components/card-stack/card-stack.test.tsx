import {fireEvent, render, screen, setupUser} from "@sy-inc/testing/helpers";
import {createRef} from "react";

import {CardStack} from "@/components/card-stack";

import {CardStackFixture} from "./fixtures";

const depths = () =>
  screen
    .getAllByTestId(/^[A-E]$/)
    .map((card) => `${card.dataset["testid"]}${card.dataset["depth"]}`);
const next = () => screen.getByRole("button", {name: "Next card"});

describe("CardStack", () => {
  describe("semantics", () => {
    it("exposes only the top card, labelled with its position", () => {
      render(<CardStackFixture />);

      expect(screen.getByRole("group", {name: "Offers"})).toHaveAttribute(
        "aria-roledescription",
        "carousel",
      );
      expect(screen.getByTestId("A")).toHaveAccessibleName("1 / 3");
      expect(screen.getByTestId("A")).toHaveAttribute("data-current", "true");
      expect(screen.getByTestId("A")).not.toHaveAttribute("inert");
      expect(screen.getByTestId("B")).toHaveAttribute("inert");
      expect(screen.getByTestId("C")).toHaveAttribute("inert");
    });

    it("supports custom labels", () => {
      render(
        <CardStack aria-label="Offers">
          <CardStack.Content nextLabel="下一张">
            <CardStack.Item aria-label="First">1</CardStack.Item>
            <CardStack.Item aria-label="Second">2</CardStack.Item>
          </CardStack.Content>
        </CardStack>,
      );

      expect(screen.getByRole("button", {name: "下一张"})).toBeInTheDocument();
      expect(screen.getByRole("group", {name: "First"})).toBeInTheDocument();
    });

    it("renders a single card as plain content", async () => {
      const user = setupUser();
      const onIndexChange = vi.fn();

      render(<CardStackFixture count={1} onIndexChange={onIndexChange} />);

      expect(screen.queryByRole("button")).not.toBeInTheDocument();
      expect(screen.queryByTestId("dots")).not.toBeInTheDocument();
      expect(screen.getByRole("group", {name: "Offers"})).not.toHaveAttribute(
        "aria-roledescription",
      );
      expect(screen.getByTestId("A")).not.toHaveAttribute("role");

      await user.click(screen.getByAltText("Card A"));
      expect(onIndexChange).not.toHaveBeenCalled();
    });

    it("throws when a part is used outside its parent", () => {
      const error = vi.spyOn(console, "error").mockImplementation(() => {});

      expect(() => render(<CardStack.Dots />)).toThrow("inside CardStack");
      expect(() => render(<CardStack.Item />)).toThrow("inside CardStack.Content");
      error.mockRestore();
    });
  });

  describe("throwing", () => {
    it("supports click, Enter, and Space, and starts over after the last card", async () => {
      const user = setupUser();
      const onIndexChange = vi.fn();

      render(<CardStackFixture onIndexChange={onIndexChange} />);
      expect(depths()).toEqual(["A0", "B1", "C2"]);

      await user.click(screen.getByAltText("Card A"));
      expect(depths()).toEqual(["A2", "B0", "C1"]);

      await user.tab();
      expect(next()).toHaveFocus();
      await user.keyboard("{Enter}");
      expect(depths()).toEqual(["A1", "B2", "C0"]);
      await user.keyboard(" ");
      expect(depths()).toEqual(["A0", "B1", "C2"]);
      expect(onIndexChange.mock.calls).toEqual([[1], [2], [0]]);
      expect(next()).toHaveFocus();
    });

    it("calls onIndexChange without moving while the controlled index stays put", async () => {
      const user = setupUser();
      const onIndexChange = vi.fn();
      const {rerender} = render(<CardStackFixture index={0} onIndexChange={onIndexChange} />);

      await user.click(screen.getByAltText("Card A"));
      expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(1);
      expect(depths()).toEqual(["A0", "B1", "C2"]);

      rerender(<CardStackFixture index={2} onIndexChange={onIndexChange} />);
      expect(depths()).toEqual(["A1", "B2", "C0"]);
    });

    it("leaves clicks on controls inside a card alone", async () => {
      const user = setupUser();
      const onIndexChange = vi.fn();

      render(<CardStackFixture onIndexChange={onIndexChange} />);
      await user.click(screen.getByRole("link", {name: "Open A"}));

      expect(onIndexChange).not.toHaveBeenCalled();
    });

    it("moves focus from the leaving card to the button", async () => {
      const user = setupUser();

      render(<CardStackFixture />);
      screen.getByRole("link", {name: "Open A"}).focus();
      fireEvent.click(screen.getByAltText("Card A"));

      expect(next()).toHaveFocus();
      await user.keyboard("{Enter}");
      expect(depths()).toEqual(["A1", "B2", "C0"]);
    });

    it("keeps a valid top card when cards are removed", () => {
      const {rerender} = render(<CardStackFixture count={5} index={4} />);

      expect(screen.getByTestId("E")).toHaveAttribute("data-current", "true");
      rerender(<CardStackFixture count={3} index={4} />);
      expect(depths()).toEqual(["A2", "B0", "C1"]);
    });
  });

  it("marks the current dot and hides the dots from assistive technology", async () => {
    const user = setupUser();

    render(<CardStackFixture />);
    const dots = screen.getByTestId("dots");
    const current = () => [...dots.children].map((dot) => dot.hasAttribute("data-current"));

    expect(dots).toHaveAttribute("aria-hidden", "true");
    expect(current()).toEqual([true, false, false]);
    await user.click(screen.getByAltText("Card A"));
    expect(current()).toEqual([false, true, false]);
  });

  it("supports native props, handlers, and refs on every part", async () => {
    const user = setupUser();
    const onClick = vi.fn();
    const [root, content, item] = [
      createRef<HTMLDivElement>(),
      createRef<HTMLDivElement>(),
      createRef<HTMLDivElement>(),
    ];

    render(
      <CardStack ref={root} className="mt-4">
        <CardStack.Content ref={content} className="h-40" style={{color: "red"}} onClick={onClick}>
          <CardStack.Item ref={item} className="w-20" id="first">
            One
          </CardStack.Item>
          <CardStack.Item>Two</CardStack.Item>
        </CardStack.Content>
      </CardStack>,
    );

    expect(root.current).toHaveClass("card-stack", "mt-4");
    expect(content.current).toHaveClass("card-stack__content", "h-40");
    expect(content.current).toHaveStyle({color: "rgb(255, 0, 0)"});
    expect(item.current).toHaveClass("card-stack__item", "w-20");
    await user.click(screen.getByText("One"));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(item.current).toHaveAttribute("data-depth", "1");
  });
});
