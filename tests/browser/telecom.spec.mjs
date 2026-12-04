import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const fiber = "/node_modules/.vite/deps/@react-three_fiber.js";
const params = "/src/scenes/telecom/params.ts";
async function ready(page, extra = "") {
  await page.goto("/?m=telecom&device=landline" + extra);
  await expect(page.locator(".tl-lens-stage canvas")).toBeVisible();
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
async function tool(page, name) {
  const button = page.locator('.tl-main-shell > .explorer-shell > .explorer-scene > .explorer-dock').getByRole('button', { name, exact: true });
  if (await button.getAttribute('aria-expanded') !== 'true') await button.click();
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
      new Promise(resolve => { let frames = 0; const tick = () => ++frames === 12 ? resolve() : requestAnimationFrame(tick); requestAnimationFrame(tick); }),
  );
}

test("catalogue is lazy, immersive scene has no site-sidebar gap, every part selects in browser and schematic", async ({
  page,
}) => {
  test.setTimeout(360_000);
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
    await tool(page, "Parts");
    await page.getByTestId(`part-${c.id}`).click();
    await expect(page.getByTestId("telecom-selected")).toHaveText(c.name);
  }
  await tool(page, "View tools");
  await page.getByRole("button", { name: "Circuit", exact: true }).click();
  for (const c of components) {
    await page
      .getByRole("button", { name: `Schematic: ${c.name}`, exact: true })
      .click();
    await expect(page.getByTestId("telecom-selected")).toHaveText(c.name);
    await tool(page, "Parts");
    await expect(page.getByTestId(`part-${c.id}`)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await tool(page, "Inspect");
  }
  await page.screenshot({ path: "screenshots/telecom-circuit.png" });
  expect(errors).toEqual([]);
});

test("all 69 rendered component groups are raycast-selectable when isolated, focus, hide and assembly restore work", async ({
  page,
}) => {
  test.setTimeout(360_000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await ready(page);
  const parts = await page.evaluate(async () =>
    (
      await import("/src/scenes/telecom/devices/landline/definition.ts")
    ).landline.components.map((c) => ({ id: c.id, name: c.name })),
  );
  for (const part of parts) {
    await tool(page, "Parts");
    await page.getByTestId(`part-${part.id}`).click();
    await page.getByRole("button", { name: "Isolate", exact: true }).click();
    await expect.poll(() => page.evaluate(async path => {
      const f = await import(path);
      const s = [...f._roots.values()][0].store.getState();
      return Math.abs(s.size.width - s.gl.domElement.getBoundingClientRect().width);
    }, fiber)).toBeLessThan(1);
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
  await tool(page, "Inspect");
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
  await tool(page, "View tools");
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
  await tool(page, "Labs");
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
    await expect(page.locator(".tl-lens-phase")).toHaveText(
      scenario === "dtmf" ? "ON-HOOK" : "CONNECTED",
    );
    await seek(page, 0);
    await expect(page.locator(".tl-lens-phase")).toHaveText(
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
  await expect(page.locator(".tl-lens-phase")).toHaveText(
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
