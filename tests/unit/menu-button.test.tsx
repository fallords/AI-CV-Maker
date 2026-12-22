import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MenuButton, menuItem } from "@/components/builder/MenuButton";

function renderMenu() {
  return render(
    <MenuButton triggerContent="Add" triggerClassName="" panelLabel="Examples">
      {(run) => (
        <>
          <button type="button" className={menuItem} onClick={run(() => {})}>
            First
          </button>
          <button type="button" className={menuItem} onClick={run(() => {})}>
            Second
          </button>
        </>
      )}
    </MenuButton>,
  );
}

/** Pretends the open panel's bottom edge is `bottom` px from the top of an 800px window. */
function panelBottomAt(bottom: number) {
  vi.spyOn(window, "innerHeight", "get").mockReturnValue(800);
  const original = Element.prototype.getBoundingClientRect;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    if (this.getAttribute("role") === "group") return { top: bottom - 300, bottom, left: 0, right: 300 } as DOMRect;
    return original.call(this);
  });
  return vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("MenuButton", () => {
  it("scrolls a panel that opens past the bottom of the screen into view, then focuses its first item", async () => {
    const scroll = panelBottomAt(1100);
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole("button", { name: "Add" }));
    const panel = screen.getByRole("group", { name: "Examples" });
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll.mock.contexts[0]).toBe(panel);
    // Reduced motion (no matchMedia in jsdom counts as reduced): no smooth scrolling.
    expect(scroll).toHaveBeenCalledWith({ block: "nearest", behavior: "auto" });
    expect(screen.getByRole("button", { name: "First" })).toHaveFocus();
  });

  it("leaves the page where it is when the panel fits", async () => {
    const scroll = panelBottomAt(700);
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(scroll).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "First" })).toHaveFocus();
  });
});
