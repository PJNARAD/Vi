import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const fiber = "/node_modules/.vite/deps/@react-three_fiber.js";
const params = "/src/scenes/telecom/params.ts";
async function ready(page, extra = "") {
  await page.goto("/?m=telecom&device=landline" + extra);
  await expect(page.locator(".tl-stage canvas")).toBeVisible();
  await page.evaluate(async () => {
    const { useSettingsStore } = await import("/src/store/useSettingsStore.ts");
    useSettingsStore.getState().set({ motion: "reduce", quality: "low" });
  });
  await expect
    .poll(() =>
      page.evaluate(async (path) => {
        const f = await import(path);
        const s = [...f._roots.values()][0]?.store.getState();
        return s?.scene
          .getObjectByName("landline-device")
          ?.children.filter((c) => c.name.startsWith("telecom:")).length;
      }, fiber),
    )
    .toBe(69);
}
async function setRange(locator, value) {
  await locator.evaluate((el, v) => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set.call(el, String(v));
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
}
async function seek(page, time) {
  await setRange(
    page.getByRole("slider", { name: "Telephone simulation time" }),
    time,
  );
}
async function frame(page) {
  await page.evaluate(
    () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
}

test("catalogue is lazy, immersive scene has no site-sidebar gap, every part selects in browser and schematic", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const requests = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.goto("/?m=telecom");
  await expect(
    page.getByRole("heading", { name: "Telecommunication Lab", exact: true }),
  ).toBeVisible();
  expect(requests.some((url) => url.includes("/devices/landline/"))).toBe(
    false,
  );
  await page.getByRole("button", { name: "Open the telephone" }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator(".sidebar")).toHaveCount(0);
  expect((await page.locator(".tl").boundingBox()).x).toBe(0);
  const components = await page.evaluate(async () =>
    (
      await import("/src/scenes/telecom/devices/landline/definition.ts")
    ).landline.components.map((c) => ({ id: c.id, name: c.name })),
  );
  for (const c of components) {
    await page.getByTestId(`part-${c.id}`).click();
    await expect(page.getByTestId("telecom-selected")).toHaveText(c.name);
  }
  await page.getByRole("button", { name: "Circuit", exact: true }).click();
  for (const c of components) {
    await page
      .getByRole("button", { name: `Schematic: ${c.name}`, exact: true })
      .click();
    await expect(page.getByTestId("telecom-selected")).toHaveText(c.name);
    await expect(page.getByTestId(`part-${c.id}`)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }
  await page.screenshot({ path: "screenshots/telecom-circuit.png" });
  expect(errors).toEqual([]);
});

test("all 69 rendered component groups are raycast-selectable when isolated, focus, hide and assembly restore work", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await ready(page);
  const parts = await page.evaluate(async () =>
    (
      await import("/src/scenes/telecom/devices/landline/definition.ts")
    ).landline.components.map((c) => ({ id: c.id, name: c.name })),
  );
  for (const part of parts) {
    await page.getByTestId(`part-${part.id}`).click();
    await page.getByRole("button", { name: "Isolate", exact: true }).click();
    await frame(page);
    // Intersect triangles of the real geometry, then dispatch a real browser pointer click.
    const point = await page.evaluate(
      async ({ fiber, id }) => {
        const f = await import(fiber);
        const T = await import("/node_modules/.vite/deps/three.js");
        const s = [...f._roots.values()][0].store.getState();
        const group = s.scene.getObjectByName("telecom:" + id);
        s.scene.updateMatrixWorld(true);
        s.camera.updateMatrixWorld(true);
        const rect = s.gl.domElement.getBoundingClientRect();
        let result = null;
        group.traverse((mesh) => {
          if (result || !mesh.isMesh || !mesh.geometry?.attributes.position)
            return;
          const a = mesh.geometry.attributes.position,
            indices = mesh.geometry.index;
          const step = Math.max(
            3,
            Math.floor((indices?.count ?? a.count) / 50 / 3) * 3,
          );
          for (let i = 0; i < (indices?.count ?? a.count) - 2; i += step) {
            const p = new T.Vector3();
            for (let j = 0; j < 3; j++)
              p.add(
                new T.Vector3().fromBufferAttribute(
                  a,
                  indices ? indices.getX(i + j) : i + j,
                ),
              );
            p.multiplyScalar(1 / 3)
              .applyMatrix4(mesh.matrixWorld)
              .project(s.camera);
            if (Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.95) {
              result = {
                x: rect.x + ((p.x + 1) * rect.width) / 2,
                y: rect.y + ((1 - p.y) * rect.height) / 2,
              };
              break;
            }
          }
        });
        return result;
      },
      { fiber, id: part.id },
    );
    expect(point, part.id).toBeTruthy();
    // Clear selected id without changing isolation or framing; the pointer must select it again.
    await page.evaluate(
      async ({ params }) =>
        (await import(params)).telecomParams.set({ part: "" }),
      { params },
    );
    await frame(page);
    await page.mouse.click(point.x, point.y);
    await expect
      .poll(
        () =>
          page.evaluate(
            async (path) => (await import(path)).telecomParams.get().part,
            params,
          ),
        { message: part.id },
      )
      .toBe(part.id);
  }
  await page.getByRole("button", { name: "Hide", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(async (path) => {
        const f = await import(path);
        return [...f._roots.values()][0].store
          .getState()
          .scene.getObjectByName("telecom:mount-4").visible;
      }, fiber),
    )
    .toBe(false);
  await page.getByRole("button", { name: "Reset telephone model" }).click();
  await page.getByRole("button", { name: "Explode", exact: true }).click();
  await frame(page);
  await expect
    .poll(() =>
      page.evaluate(async (path) => {
        const f = await import(path);
        return [...f._roots.values()][0].store
          .getState()
          .scene.getObjectByName("telecom:cover").position.y;
      }, fiber),
    )
    .toBeCloseTo(2.6, 1);
  await page.screenshot({ path: "screenshots/telecom-exploded.png" });
  await page.getByRole("button", { name: "Assemble", exact: true }).click();
  await frame(page);
  await expect
    .poll(() =>
      page.evaluate(async (path) => {
        const f = await import(path);
        return [...f._roots.values()][0].store
          .getState()
          .scene.getObjectByName("telecom:cover").position.y;
      }, fiber),
    )
    .toBeCloseTo(0.9, 1);
  expect(errors).toEqual([]);
});

test("six simulations replay and scrub, manual DTMF dual tones decode and faults affect the correct direction", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await ready(page);
  for (const scenario of [
    "making",
    "voice",
    "receiving",
    "dtmf",
    "exchange",
    "failure",
  ]) {
    await page.getByLabel("Functional simulation").selectOption(scenario);
    await seek(
      page,
      scenario === "receiving" ? 7 : scenario === "dtmf" ? 8 : 16,
    );
    await expect(page.locator(".tl-readout>span").first()).toHaveText(
      scenario === "dtmf" ? "ON-HOOK" : "CONNECTED",
    );
    await seek(page, 0);
    await expect(page.locator(".tl-readout>span").first()).toHaveText(
      "ON-HOOK",
    );
  }
  await page.getByLabel("Functional simulation").selectOption("dtmf");
  await page.getByRole("button", { name: "Dial 5", exact: true }).click();
  await expect(page.getByTestId("dtmf-decoded")).toContainText(
    "Receiver identifies: 5",
  );
  await expect(page.locator(".tl-frequency-pair")).toContainText("770");
  await expect(page.locator(".tl-frequency-pair")).toContainText("1336");
  await page.getByLabel("High-group tone").uncheck();
  await expect(page.getByTestId("dtmf-decoded")).toContainText("no valid pair");
  await page.getByLabel("High-group tone").check();
  await page
    .getByRole("button", { name: "Enable quiet tone previews" })
    .click();
  await page.getByRole("button", { name: "Dial 8", exact: true }).click();
  await expect(page.getByTestId("dtmf-decoded")).toContainText(
    "Receiver identifies: 8",
  );
  await expect(
    page.getByText("Short, gain-limited tone preview played.", { exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: "screenshots/telecom-dtmf.png" });
  await page.getByLabel("Functional simulation").selectOption("failure");
  await seek(page, 8);
  await page
    .getByLabel("Injected component failure")
    .selectOption("microphone");
  await expect(page.getByTestId("failure-readings")).toContainText(
    "Local → far speechabsent",
  );
  await expect(page.getByTestId("failure-readings")).toContainText(
    "Far → local speechavailable",
  );
  await page.getByLabel("Injected component failure").selectOption("receiver");
  await expect(page.getByTestId("failure-readings")).toContainText(
    "Local → far speechavailable",
  );
  await expect(page.getByTestId("failure-readings")).toContainText(
    "Far → local speechabsent",
  );
  await page.getByLabel("Injected component failure").selectOption("cable");
  await expect(page.getByTestId("failure-readings")).toContainText("0.00 mA");
  await page.getByLabel("Injected component failure").selectOption("ringer");
  await page.getByRole("button", { name: "Test incoming ringing" }).click();
  await expect(page.getByTestId("failure-readings")).toContainText(
    "Incoming ring voltagepresent",
  );
  await expect(page.getByTestId("failure-readings")).toContainText(
    "Local audible alertsilent",
  );
  await page.getByRole("button", { name: "Test pickup" }).click();
  await expect(page.locator(".tl-readout>span").first()).toHaveText(
    "CONNECTED",
  );
  await page.getByRole("button", { name: "Electronics", exact: true }).click();
  await expect(
    page.getByRole("spinbutton", { name: "Local-loop resistance (number)" }),
  ).toHaveValue("1200");
  await page.getByRole("button", { name: "AC, impedance & filtering" }).click();
  await expect(
    page.getByRole("img", {
      name: "Analog signal, attenuation and RC filtering",
    }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("view tools, responsive mobile and tablet, fullscreen and catalogue exit remain usable", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await ready(page);
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Save telephone screenshot", exact: true })
    .click();
  expect((await downloadPromise).suggestedFilename()).toMatch(
    /^vi-landline-.*\.png$/,
  );
  const canvas = page.locator(".tl-stage canvas");
  const rect = await canvas.boundingBox();
  const cameraPosition = () =>
    page.evaluate(async (path) => {
      const f = await import(path);
      return [...f._roots.values()][0].store
        .getState()
        .camera.position.toArray();
    }, fiber);
  const before = await cameraPosition();
  await page.mouse.move(rect.x + rect.width * 0.5, rect.y + rect.height * 0.35);
  await page.mouse.down();
  await page.mouse.move(
    rect.x + rect.width * 0.6,
    rect.y + rect.height * 0.45,
    { steps: 8 },
  );
  await page.mouse.up();
  await frame(page);
  expect(await cameraPosition()).not.toEqual(before);
  const orbit = await cameraPosition();
  await page.mouse.wheel(0, -200);
  await frame(page);
  expect(await cameraPosition()).not.toEqual(orbit);
  await page.getByRole("button", { name: "View tools", exact: true }).click();
  await page.getByLabel("Transparent casing").check();
  await page.getByLabel("X-ray style (not an X-ray scan)").check();
  await page.getByLabel("Component labels").check();
  await page.getByLabel("Telephone clipping plane").selectOption("y");
  await expect(
    page.getByRole("slider", { name: "Clip offset", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Telephone camera preset").selectOption("top");
  await expect(page.getByLabel("Telephone camera preset")).toHaveValue("top");
  await page.getByRole("button", { name: "Show all components" }).click();
  await page
    .getByRole("button", { name: "Close telephone view tools" })
    .click();
  await page.getByRole("button", { name: "Reset telephone model" }).click();
  await page
    .getByRole("button", { name: "Enter telephone fullscreen" })
    .click();
  await expect(
    page.getByRole("button", { name: "Exit telephone fullscreen" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Exit telephone fullscreen" }).click();
  for (const width of [1024, 768, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await frame(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    if (width < 900) {
      await page.getByRole("button", { name: "Parts", exact: true }).click();
      await page.getByLabel("Search telephone components").fill("electret");
      await page.getByTestId("part-mic").click();
      await expect(page.getByTestId("telecom-selected")).toHaveText(
        "Electret microphone",
      );
      await page
        .getByRole("button", { name: "Close telephone information" })
        .click();
    }
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.querySelector(".tl-stage").getBoundingClientRect().width,
        ),
      )
      .toBeGreaterThan(0);
    await page.waitForTimeout(400); // settle the debounced resize fit, not the simulation clock
    await page.screenshot({ path: `screenshots/telecom-${width}.png` });
  }
  await page.getByRole("button", { name: "Back to device catalogue" }).click();
  await expect(
    page.getByRole("button", { name: "Open the telephone" }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByRole("button", { name: "Back to Vi" }).click();
  await expect(page.getByTestId("card-telecom")).toBeVisible();
  expect(errors).toEqual([]);
});

test("telephone UI has no serious accessibility violations", async ({
  page,
}) => {
  await ready(page);
  const audit = await new AxeBuilder({ page })
    .disableRules(["color-contrast"])
    .analyze();
  expect(
    audit.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    ),
  ).toEqual([]);
});

test("PCB inspection modal exposes detailed board components with one renderer, keyboard dismissal and responsive layout", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await ready(page);
  const opener = page.getByRole("button", {
    name: "Inspect landline PCB",
    exact: true,
  });
  await opener.click();
  const modal = page.getByRole("dialog", {
    name: "Inside the printed circuit board",
  });
  await expect(modal).toBeVisible();
  const close = modal.getByRole("button", { name: "Close PCB inspection" });
  await expect(close).toBeFocused();
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.locator(".tl-main-shell")).toHaveAttribute("inert", "");
  await expect(
    modal.getByRole("img", { name: "Detailed interactive landline PCB" }),
  ).toBeVisible();
  await expect(modal.getByTestId("telecom-selected")).toHaveText(
    "Speech network IC",
  );
  await page.keyboard.press("Shift+Tab");
  expect(
    await page.evaluate(
      () => !!document.activeElement.closest('[role="dialog"]'),
    ),
  ).toBe(true);
  const parts = await page.evaluate(async () => {
    const { landline } =
      await import("/src/scenes/telecom/devices/landline/definition.ts");
    const { pcbComponents } =
      await import("/src/scenes/telecom/devices/landline/PCBModal.tsx");
    return pcbComponents(landline).map((c) => ({
      id: c.id,
      name: c.name,
      designator: c.designator,
    }));
  });
  expect(parts.length).toBeGreaterThan(25);
  for (const part of parts) {
    await modal
      .getByRole("navigation", { name: "PCB components" })
      .getByRole("button", {
        name: new RegExp(
          "^" + part.designator.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " ",
        ),
      })
      .click();
    await expect(modal.getByTestId("telecom-selected")).toHaveText(part.name);
  }
  await modal.getByLabel("Search PCB components").fill("bias resistor");
  await modal
    .getByRole("navigation", { name: "PCB components" })
    .getByRole("button")
    .click();
  await expect(modal.getByTestId("telecom-selected")).toHaveText(
    "Microphone bias resistor",
  );
  await modal.getByLabel("Search PCB components").fill("");
  await modal.getByLabel("PCB camera view").selectOption("top");
  await modal.getByLabel("Labels", { exact: true }).check();
  await modal.getByLabel("IC functional regions").check();
  await modal.getByRole("button", { name: "Focus", exact: true }).click();
  await modal.getByRole("button", { name: "Isolate", exact: true }).click();
  await modal.getByRole("button", { name: "Hide", exact: true }).click();
  await expect(
    modal.getByRole("button", { name: "Show", exact: true }),
  ).toBeVisible();
  await modal.getByRole("button", { name: "Show entire PCB" }).click();
  await page.screenshot({ path: "screenshots/telecom-pcb-desktop.png" });
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(page.locator(".tl-stage canvas")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await opener.click();
  await expect(modal).toBeVisible();
  await expect(modal.locator("canvas")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await modal.getByLabel("Search PCB components").fill("ringer");
  await modal
    .getByRole("navigation", { name: "PCB components" })
    .getByRole("button", { name: /U3 / })
    .click();
  await expect(modal.getByTestId("telecom-selected")).toHaveText(
    "Electronic ringer IC",
  );
  await page.screenshot({ path: "screenshots/telecom-pcb-mobile.png" });
  await close.scrollIntoViewIfNeeded();
  await close.click();
  await expect(modal).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const appearance of ["dotted", "dark", "white"]) {
  test(`landline and PCB backgrounds follow the home page ${appearance} setting`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("combobox", { name: "Background appearance" }).selectOption(appearance);
    const backdrop = await page.locator(".app").evaluate((el) => {
      const css = getComputedStyle(el);
      return { color: css.backgroundColor, image: css.backgroundImage, size: css.backgroundSize };
    });
    await ready(page);
    const expectBackdrop = async (locator) => {
      await expect.poll(() => locator.evaluate((el) => {
        const css = getComputedStyle(el);
        return { color: css.backgroundColor, image: css.backgroundImage, size: css.backgroundSize };
      })).toEqual(backdrop);
    };
    await expect(page.locator("html")).toHaveAttribute("data-appearance", appearance);
    await expectBackdrop(page.locator(".tl-explorer"));
    await page.getByRole("button", { name: "Inspect landline PCB", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Inside the printed circuit board" })).toBeVisible();
    await expectBackdrop(page.locator(".tl-pcb-canvas"));
    // Viewport wrappers must not cover the chosen workspace background.
    await expect(page.locator(".tl-pcb-canvas > .viewport")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(page.locator(".tl-pcb-canvas > .viewport")).toHaveCSS("background-image", "none");
    await page.getByRole("button", { name: "Close PCB inspection" }).click();
    await expectBackdrop(page.locator(".tl-explorer"));
  });
}

test("tablet rotation keeps inspectors beside the 3D view and PCB controls out of its canvas", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await ready(page);
  for (const size of [
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1180, height: 820 },
    { width: 768, height: 1024 },
  ]) {
    await page.setViewportSize(size);
    const panel = page.locator(".tl-information");
    if (!(await panel.isVisible())) {
      await page.getByRole("button", { name: "Inspect", exact: true }).click();
    }
    await expect(panel).toBeVisible();
    const stage = await page.locator(".tl-stage").boundingBox();
    const inspector = await panel.boundingBox();
    // Portrait uses a bottom sheet; landscape tablets dock it to the right.
    expect(stage.x + stage.width <= inspector.x + 1 || stage.y + stage.height <= inspector.y + 1).toBe(true);
    await page.getByRole("button", { name: "Inspect landline PCB", exact: true }).click();
    const modal = page.getByRole("dialog", { name: "Inside the printed circuit board" });
    await expect(modal).toBeVisible();
    const canvas = await page.locator(".tl-pcb-canvas").boundingBox();
    const toolbar = await page.locator(".tl-pcb-toolbar").boundingBox();
    const search = await page.locator(".tl-pcb-search").boundingBox();
    expect(canvas.height).toBeGreaterThanOrEqual(200);
    expect(toolbar.y + toolbar.height).toBeLessThanOrEqual(canvas.y + 1);
    expect(canvas.y + canvas.height).toBeLessThanOrEqual(search.y);
    await modal.getByLabel("PCB camera view").selectOption("top");
    await modal.getByLabel("Labels", { exact: true }).check();
    await modal.getByRole("button", { name: "Close PCB inspection" }).click();
    await expect(page.locator(".tl-stage canvas")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
