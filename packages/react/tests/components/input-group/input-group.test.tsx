import type {ComponentProps} from "react";

import {render, screen, setupUser} from "@sy-inc/testing/helpers";
import {createRef} from "react";

import {Button} from "@/components/button";
import {InputGroup} from "@/components/input-group";
import {Label} from "@/components/label";
import {FileTrigger} from "@/components/rac";
import {TextField} from "@/components/textfield";

describe("InputGroup", () => {
  let user: ReturnType<typeof setupUser>;

  beforeAll(() => {
    user = setupUser();
  });

  const renderGroup = (props: ComponentProps<typeof TextField> = {}) =>
    render(
      <TextField {...props}>
        <Label>Amount</Label>
        <InputGroup>
          <InputGroup.Prefix>$</InputGroup.Prefix>
          <InputGroup.Input />
          <InputGroup.Suffix>USD</InputGroup.Suffix>
        </InputGroup>
      </TextField>,
    );

  it("exposes compound data-slots under TextField", () => {
    renderGroup();

    expect(document.querySelector('[data-slot="input-group"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="input-group-prefix"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="input-group-input"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="input-group-suffix"]')).not.toBeNull();
  });

  it("exposes BEM block on the group", () => {
    renderGroup();

    expect(document.querySelector('[data-slot="input-group"]')?.className).toEqual(
      expect.stringContaining("input-group"),
    );
  });

  it("exposes accessible name on the input", () => {
    renderGroup();

    expect(screen.getByRole("textbox", {name: "Amount"})).toBeInTheDocument();
  });

  it("supports focusing the input when Prefix is clicked", async () => {
    renderGroup();

    const input = screen.getByRole("textbox", {name: "Amount"});
    const prefix = document.querySelector('[data-slot="input-group-prefix"]');

    expect(prefix).not.toBeNull();
    await user.click(prefix!);

    expect(input).toHaveFocus();
  });

  it("supports focusing the input when Suffix is clicked", async () => {
    renderGroup();

    const input = screen.getByRole("textbox", {name: "Amount"});
    const suffix = document.querySelector('[data-slot="input-group-suffix"]');

    expect(suffix).not.toBeNull();
    await user.click(suffix!);

    expect(input).toHaveFocus();
  });

  it("supports focusing the textarea when Prefix is clicked", async () => {
    render(
      <TextField>
        <Label>Notes</Label>
        <InputGroup>
          <InputGroup.Prefix>@</InputGroup.Prefix>
          <InputGroup.TextArea />
        </InputGroup>
      </TextField>,
    );

    await user.click(document.querySelector('[data-slot="input-group-prefix"]')!);

    expect(screen.getByRole("textbox", {name: "Notes"})).toHaveFocus();
  });

  it("exposes the group element through ref", () => {
    const ref = createRef<HTMLDivElement>();

    render(
      <InputGroup ref={ref}>
        <InputGroup.Input aria-label="Amount" />
      </InputGroup>,
    );

    expect(ref.current).toHaveAttribute("data-slot", "input-group");
  });

  it("exposes inherited variant from TextField", () => {
    renderGroup({variant: "secondary"});

    expect(document.querySelector('[data-slot="input-group"]')?.className).toEqual(
      expect.stringContaining("input-group--secondary"),
    );
  });

  it("supports disabling the input via TextField", () => {
    renderGroup({isDisabled: true});

    expect(screen.getByRole("textbox", {name: "Amount"})).toBeDisabled();
  });

  it("supports TextArea slot composition", () => {
    render(
      <TextField>
        <Label>Notes</Label>
        <InputGroup>
          <InputGroup.Prefix>#</InputGroup.Prefix>
          <InputGroup.TextArea />
        </InputGroup>
      </TextField>,
    );

    expect(document.querySelector('[data-slot="input-group-textarea"]')).not.toBeNull();
    expect(screen.getByRole("textbox", {name: "Notes"})).toBeInTheDocument();
  });

  it("supports a FileTrigger in the suffix without leaking TextField input props", async () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    const {container} = render(
      <TextField value="https://example.com/a.png" onChange={onChange}>
        <Label>Image</Label>
        <InputGroup>
          <InputGroup.Input />
          <InputGroup.Suffix>
            <FileTrigger onSelect={onSelect}>
              <Button>Upload</Button>
            </FileTrigger>
          </InputGroup.Suffix>
        </InputGroup>
      </TextField>,
    );
    const textbox = screen.getByRole("textbox", {name: "Image"});
    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!;

    expect(textbox).toHaveValue("https://example.com/a.png");
    expect(fileInput).not.toHaveAttribute("id", textbox.id);

    await user.upload(fileInput, new File(["x"], "a.png", {type: "image/png"}));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
  });

  describe("password toggle", () => {
    const renderPasswordGroup = (type = "password") =>
      render(
        <InputGroup>
          <InputGroup.Input aria-label="Password" type={type} />
          <InputGroup.Suffix>
            <InputGroup.PasswordToggle />
          </InputGroup.Suffix>
        </InputGroup>,
      );

    it("toggles password visibility", async () => {
      const {container} = renderPasswordGroup();
      const input = container.querySelector('[data-slot="input-group-input"]');

      expect(input).toHaveAttribute("type", "password");

      await user.click(screen.getByRole("button", {name: "Show password"}));
      expect(input).toHaveAttribute("type", "text");

      await user.click(screen.getByRole("button", {name: "Hide password"}));
      expect(input).toHaveAttribute("type", "password");
    });

    it("leaves non-password inputs untouched", async () => {
      const {container} = renderPasswordGroup("email");
      const input = container.querySelector('[data-slot="input-group-input"]');

      await user.click(screen.getByRole("button", {name: "Show password"}));

      expect(input).toHaveAttribute("type", "email");
    });
  });
});
