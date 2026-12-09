import {act, render, screen} from "@sy-inc/testing/helpers";

import {Avatar} from "@/components/avatar";

describe("Avatar", () => {
  it("renders fallback text content", () => {
    render(
      <Avatar>
        <Avatar.Fallback>JD</Avatar.Fallback>
      </Avatar>,
    );

    expect(screen.getByText("JD")).toBeInTheDocument();
  });

  it("exposes BEM block class on the root", () => {
    render(
      <Avatar data-testid="avatar">
        <Avatar.Fallback>JD</Avatar.Fallback>
      </Avatar>,
    );

    expect(screen.getByTestId("avatar").className).toEqual(expect.stringContaining("avatar"));
  });

  it("exposes color fallback BEM modifier", () => {
    render(
      <Avatar color="accent">
        <Avatar.Fallback data-testid="fallback">AC</Avatar.Fallback>
      </Avatar>,
    );

    expect(screen.getByTestId("fallback").className).toEqual(
      expect.stringContaining("avatar__fallback--accent"),
    );
  });

  it("supports data attribute passthrough", () => {
    render(
      <Avatar data-foo="bar" data-testid="avatar">
        <Avatar.Fallback>JD</Avatar.Fallback>
      </Avatar>,
    );

    expect(screen.getByTestId("avatar")).toHaveAttribute("data-foo", "bar");
  });

  it("supports a custom render element", () => {
    render(
      <Avatar render={(props) => <b {...props} data-testid="custom" />}>
        <Avatar.Fallback>JD</Avatar.Fallback>
      </Avatar>,
    );

    expect(screen.getByTestId("custom").tagName).toBe("B");
    expect(screen.getByTestId("custom").className).toEqual(expect.stringContaining("avatar"));
  });

  describe("Avatar.Image", () => {
    const preloads: HTMLImageElement[] = [];

    beforeEach(() => {
      const RealImage = window.Image;

      preloads.length = 0;
      vi.spyOn(window, "Image").mockImplementation(function () {
        const image = new RealImage();

        preloads.push(image);

        return image;
      } as unknown as () => HTMLImageElement);
    });

    afterEach(() => vi.restoreAllMocks());

    it("renders the fallback until the image loads, then swaps to the image", () => {
      render(
        <Avatar>
          <Avatar.Image alt="Jane" src="/jane.png" />
          <Avatar.Fallback>JD</Avatar.Fallback>
        </Avatar>,
      );

      expect(screen.getByText("JD")).toBeInTheDocument();
      expect(screen.queryByRole("img")).not.toBeInTheDocument();

      const [preload] = preloads;

      Object.defineProperty(preload, "naturalWidth", {value: 40});
      act(() => preload!.dispatchEvent(new Event("load")));

      expect(screen.getByRole("img", {name: "Jane"})).toHaveAttribute("src", "/jane.png");
      expect(screen.queryByText("JD")).not.toBeInTheDocument();
    });

    it("keeps the fallback when the image fails", () => {
      render(
        <Avatar>
          <Avatar.Image alt="Jane" src="/broken.png" />
          <Avatar.Fallback>JD</Avatar.Fallback>
        </Avatar>,
      );

      act(() => preloads[0]!.dispatchEvent(new Event("error")));

      expect(screen.queryByRole("img")).not.toBeInTheDocument();
      expect(screen.getByText("JD")).toBeInTheDocument();
    });
  });

  describe("Avatar.Fallback", () => {
    it("exposes data-slot when composed", () => {
      render(
        <Avatar>
          <Avatar.Fallback>JD</Avatar.Fallback>
        </Avatar>,
      );

      expect(document.querySelector('[data-slot="avatar-fallback"]')).not.toBeNull();
    });
  });
});
