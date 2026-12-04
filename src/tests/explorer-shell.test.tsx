import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Info, SlidersHorizontal } from "lucide-react";
import { Slider } from "../components/controls/Controls";
import { useState } from "react";
import {
  ExplorerShell,
  useExplorerPanel,
} from "../components/layout/ExplorerShell";

function Fixture() {
  const { panel, setPanel } = useExplorerPanel();
  const [value, setValue] = useState(5);
  return (
    <ExplorerShell
      title="Instrument"
      panel={panel}
      onPanelChange={setPanel}
      panels={[
        {
          id: "settings",
          title: "Settings",
          icon: SlidersHorizontal,
          content: (
            <>
              <input aria-label="Retained value" defaultValue="original" />
              <Slider
                label="Magnitude"
                value={value}
                min={0}
                max={10}
                step={1}
                onChange={setValue}
              />
            </>
          ),
        },
        {
          id: "info",
          title: "Information",
          icon: Info,
          content: <p>Educational content</p>,
        },
      ]}
    >
      <div data-testid="stable-model">Model</div>
    </ExplorerShell>
  );
}
afterEach(cleanup);
describe("model-first explorer architecture", () => {
  it("starts with no optional panel or reserved panel layout", () => {
    render(<Fixture />);
    expect(screen.queryByRole("complementary")).toBeNull();
    expect(document.querySelector(".explorer-shell")).toHaveAttribute(
      "data-panel-open",
      "false",
    );
  });
  it("allows only one panel, preserves its edits, and never remounts the model", () => {
    render(<Fixture />);
    const model = screen.getByTestId("stable-model");
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.change(screen.getByLabelText("Retained value"), {
      target: { value: "edited" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Information" }));
    expect(screen.getAllByRole("complementary")).toHaveLength(1);
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByLabelText("Retained value")).toHaveValue("edited");
    expect(screen.getByTestId("stable-model")).toBe(model);
  });
  it("lets a numeric editor consume Escape without closing its panel or committing a draft", () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    const input = screen.getByRole("spinbutton", {
      name: "Magnitude (number)",
    });
    fireEvent.change(input, { target: { value: "8" } });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input).toHaveValue(5);
    expect(
      screen.getByRole("complementary", { name: "Settings" }),
    ).toBeVisible();
  });
  it("closes on Escape and returns focus to the dock opener", () => {
    render(<Fixture />);
    const opener = screen.getByRole("button", { name: "Settings" });
    opener.focus();
    fireEvent.click(opener);
    expect(
      screen.getByRole("button", { name: "Close Settings" }),
    ).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("button", { name: "Close Settings" }), {
      key: "Escape",
    });
    expect(screen.queryByRole("complementary")).toBeNull();
    expect(opener).toHaveFocus();
  });
});
