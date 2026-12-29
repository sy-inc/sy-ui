import {render} from "@sy-inc/testing/browser";
import {page} from "vitest/browser";

import {Button} from "@/components/button";
import {Modal} from "@/components/modal";

import "../../../../styles/dist/sy-inc.min.css";

function RetainedModal({isOpen, opacity}: {isOpen: boolean; opacity?: number}) {
  return (
    <Modal isOpen={isOpen}>
      <Button>Open retained modal</Button>
      <Modal.Backdrop isExiting={!isOpen} style={{opacity}}>
        <Modal.Container>
          <Modal.Dialog aria-label="Retained modal">
            <Button>Inside</Button>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

/** Resolves once every exit animation has ended and the hold had a frame to release. */
const exitSettled = async (element: Element) => {
  await Promise.all(element.getAnimations({subtree: true}).map((animation) => animation.finished));
  await new Promise(requestAnimationFrame);
};

/** Opacity of both exiting parts on every frame until the modal unmounts. */
const recordExit = async () => {
  const frames: {backdrop: number; container: number}[] = [];

  for (;;) {
    const backdrop = document.querySelector('[data-slot="modal-backdrop"]');
    const container = document.querySelector('[data-slot="modal-container"]');

    if (!backdrop || !container) return frames;
    frames.push({
      backdrop: Number(getComputedStyle(backdrop).opacity),
      container: Number(getComputedStyle(container).opacity),
    });
    await new Promise(requestAnimationFrame);
  }
};

const neverRises = (values: number[]) =>
  values.every((value, index) => index === 0 || value <= values[index - 1]! + 0.001);

describe("Modal motion (browser)", () => {
  it.each(["container", "backdrop"])(
    "keeps the shorter exit hidden while a longer %s exit finishes",
    async (part) => {
      const view = (isOpen: boolean) => (
        <>
          <style>{`[data-slot="modal-${part}"][data-exiting] { animation-duration: 400ms !important; }`}</style>
          <Modal.Backdrop isOpen={isOpen}>
            <Modal.Container>
              <Modal.Dialog aria-label="Custom exit">Content</Modal.Dialog>
            </Modal.Container>
          </Modal.Backdrop>
        </>
      );
      const result = await render(view(true));
      const backdrop = document.querySelector('[data-slot="modal-backdrop"]')!;

      await Promise.all(
        backdrop.getAnimations({subtree: true}).map((animation) => animation.finished),
      );
      await result.rerender(view(false));
      const frames = await recordExit();

      expect(frames.length).toBeGreaterThan(5);
      expect(neverRises(frames.map((frame) => frame.backdrop))).toBe(true);
      expect(neverRises(frames.map((frame) => frame.container))).toBe(true);
    },
  );

  it.each([undefined, 0.6])(
    "keeps retained content hidden after its exit and restores opacity %s on reopen",
    async (opacity) => {
      const result = await render(<RetainedModal isOpen opacity={opacity} />);
      const backdrop = document.querySelector('[data-slot="modal-backdrop"]')!;

      await result.rerender(<RetainedModal isOpen={false} opacity={opacity} />);
      await exitSettled(backdrop);
      expect(getComputedStyle(backdrop).opacity).toBe("0");

      await result.rerender(<RetainedModal isOpen opacity={opacity} />);
      await expect.poll(() => getComputedStyle(backdrop).opacity).toBe(String(opacity ?? 1));
      await expect.element(page.getByRole("dialog", {name: "Retained modal"})).toBeInTheDocument();
    },
  );
});
