import { test, expect } from "@playwright/test";
test("built resource retry: five fresh identities, one ready and reusable code", async ({
  page,
}) => {
  const identities: string[] = [];
  let failures = 5;
  await page.route("**/snake-*.js?*", (route) => {
    identities.push(route.request().url());
    if (failures-- > 0) return route.abort();
    return route.continue();
  });
  await page.goto("./");
  await page.getByRole("link", { name: "Play Snake" }).click();
  for (let i = 0; i < 5; i++) {
    await expect(
      page.getByRole("heading", { name: "Snake could not start" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Retry", exact: true }).click();
  }
  await expect(
    page.getByRole("heading", { name: "Ready", exact: true }),
  ).toBeVisible();
  expect(new Set(identities).size).toBe(6);
  await expect(page.locator("canvas")).toHaveCount(1);
  await page.waitForTimeout(450);
  await expect(
    page.getByRole("heading", { name: "Ready", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Running", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Back to games" }).click();
  await page.getByRole("link", { name: "Play Snake" }).click();
  await expect(
    page.getByRole("heading", { name: "Ready", exact: true }),
  ).toBeVisible();
  expect(identities).toHaveLength(6);
});
test("keyboard controls, exclusions, pause, restart, reset and twenty route cycles", async ({
  page,
}) => {
  await page.goto("./#/games/snake");
  await page.getByRole("button", { name: "Start", exact: true }).focus();
  await page.keyboard.press("Enter");
  const play = page.getByRole("group", { name: "Snake gameplay" });
  await expect(play).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#accepted")).toHaveText("Last accepted turn: —");
  await page.keyboard.press("ArrowUp");
  await expect(page.locator("#accepted")).toHaveText(
    "Last accepted turn: Up · input 1",
  );
  await page.keyboard.press("p");
  await expect(page.locator("#state")).toContainText("Paused");
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#accepted")).toHaveText(
    "Last accepted turn: Up · input 1",
  );
  await page.getByRole("button", { name: "Show paused board details" }).click();
  await expect(page.locator("#details")).toContainText("Length 3");
  await page.getByRole("button", { name: "Restart", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Start", exact: true }),
  ).toBeFocused();
  await expect(page.locator("#accepted")).toHaveText("Last accepted turn: —");
  await page
    .getByRole("button", { name: "Reset saved best", exact: true })
    .click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page
    .getByRole("button", { name: "Reset saved best", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirm reset" }).click();
  for (let i = 0; i < 20; i++) {
    await page.getByRole("button", { name: "Start", exact: true }).click();
    if (i % 2 === 0) {
      await page.getByRole("button", { name: "Restart", exact: true }).click();
    } else {
      await page.getByRole("link", { name: "Back to games" }).click();
      await page.getByRole("link", { name: "Play Snake" }).click();
    }
    await expect(page.locator("#state")).toHaveText("Ready");
    await expect(page.locator("canvas")).toHaveCount(1);
  }
});
test("ordinary food/score/loss/reload journey with deterministic RNG, no state setter", async ({
  page,
}) => {
  // Choose food immediately ahead at (9,8): index 134 of 253 free cells.
  await page.addInitScript(() => {
    Math.random = () => 134 / 253 + 0.00001;
  });
  await page.goto("./#/games/snake");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.locator("#score")).toHaveText("10");
  await expect(page.locator("#best")).toHaveText("10");
  await expect(
    page.getByRole("heading", { name: "Game over", exact: true }),
  ).toBeVisible();
  await expect(page.locator("#score")).toHaveText("10");
  await page.reload();
  await expect(page.locator("#score")).toHaveText("0");
  await expect(page.locator("#best")).toHaveText("10");
  await expect(page.locator("#state")).toHaveText("Ready");
});
test("responsive layout, state-preserving resize pause and unknown route", async ({
  page,
}, info) => {
  await page.goto("./#/games/snake");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(page.locator("#state")).toContainText("Paused");
  for (const size of [
    { width: 360, height: 800 },
    { width: 800, height: 360 },
    { width: 768, height: 1024 },
  ]) {
    await page.setViewportSize(size);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    for (const button of await page.locator("button:visible").all()) {
      const box = await button.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  }
  await page.setViewportSize({ width: 360, height: 800 });
  await page.screenshot({
    path: `test-results/snake-${info.project.name}.png`,
    fullPage: true,
  });
  await page.goto("./#/missing");
  await expect(
    page.getByRole("heading", { name: "Game not found" }),
  ).toBeFocused();
});

test("five initializer failures release partial resources and reuse acquired code", async ({
  page,
}) => {
  await page.route("**/snake-*.js?*", async (route) => {
    const original = await route.fetch();
    const source = await original.text();
    // The fixture lives in interception only, never in the candidate artifact.
    const wrapped =
      source.replace(/export\s*\{[\s\S]*?\}\s*;?\s*$/, "") +
      `
  let failures=5; export async function initialize(root,deps,scope){
    if(failures-->0){
      const node=document.createElement('i');node.className='partial';root.append(node);
      scope.listen(window,'fixture-event',()=>{document.body.dataset.stale='listener';});
      scope.timeout(()=>{document.body.dataset.stale='timer';},500);
      scope.observe(root,()=>{});
      scope.own(()=>node.remove());
      throw new Error('injected after partial acquisition');
    }
    return ${source.match(/(\w+) as initialize/)?.[1]}(root,deps,scope);
  }`;
    await route.fulfill({
      response: original,
      body: wrapped,
      contentType: "text/javascript",
    });
  });
  await page.goto("./#/games/snake");
  for (let i = 0; i < 5; i++) {
    await expect(
      page.getByRole("heading", { name: "Snake could not start" }),
    ).toBeVisible();
    await expect(page.locator(".attempt,.partial")).toHaveCount(0);
    await page.evaluate(() => window.dispatchEvent(new Event("fixture-event")));
    expect(await page.locator("body").getAttribute("data-stale")).toBeNull();
    await page.getByRole("button", { name: "Retry", exact: true }).click();
  }
  await expect(page.locator("#state")).toHaveText("Ready");
  await page.waitForTimeout(600);
  expect(await page.locator("body").getAttribute("data-stale")).toBeNull();
  await expect(page.locator("canvas")).toHaveCount(1);
});

test("pending initialization times out and late continuation cannot revive abandoned DOM", async ({
  page,
}) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await page.route("**/snake-*.js?*", async (route) => {
    await route.fulfill({
      contentType: "text/javascript",
      body: `export async function initialize(root,deps,scope){
   const node=document.createElement('i');root.append(node);scope.own(()=>node.remove());
   await new Promise(resolve=>setTimeout(resolve,12000));
   scope.listen(window,'late-event',()=>{document.body.dataset.stale='late';});
   scope.timeout(()=>{document.body.dataset.stale='late-timer';},1);
   if(scope.canCommit())root.append(document.createElement('canvas'));
   return {dispose:scope.dispose,activate:()=>{document.body.dataset.stale='activate';}};
  }`,
    });
  });
  await page.goto("./#/games/snake");
  await expect(page.locator(".attempt i")).toHaveCount(1);
  await page.clock.runFor(10000);
  await expect(
    page.getByRole("heading", { name: "Snake could not start" }),
  ).toBeVisible();
  await expect(page.locator(".attempt")).toHaveCount(0);
  await page.getByRole("link", { name: "Back to games" }).click();
  await expect(page.locator("#launch")).toBeVisible();
  await page.clock.runFor(3000);
  await page.evaluate(() => window.dispatchEvent(new Event("late-event")));
  expect(await page.locator("body").getAttribute("data-stale")).toBeNull();
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("controlled full-board browser win commits final score and locks steering", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw Error("denied"); };
  });
  await page.route("**/snake-*.js?*", async (route) => {
    const response = await route.fetch();
    const source = await response.text();
    const snake = [{ x: 0, y: 0 }];
    for (let y = 1; y < 16; y++) snake.push({ x: 0, y });
    for (let x = 1; x < 16; x++) {
      if (x % 2) for (let y = 15; y >= 1; y--) snake.push({ x, y });
      else for (let y = 1; y < 16; y++) snake.push({ x, y });
    }
    for (let x = 15; x >= 2; x--) snake.push({ x, y: 0 });
    const fixture = {
      status: "ready",
      snake,
      direction: "right",
      queue: [],
      food: { x: 1, y: 0 },
      score: 2520,
      pauseReason: null,
    };
    const pattern =
      /function (\w+)\((\w+)\) \{\n\tlet (\w+) = \[\n[\s\S]*?\n\}\n(?=function)/;
    expect(source).toMatch(pattern);
    const body = source.replace(
      pattern,
      (_all, name, arg) =>
        `function ${name}(${arg}) { return ${JSON.stringify(fixture)}; }\n`,
    );
    await route.fulfill({ response, body, contentType: "text/javascript" });
  });
  await page.goto("./#/games/snake");
  await page.getByRole("button", { name: "Start", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#state")).toHaveText("You won!");
  await expect(page.locator("#live")).toHaveText("You won. Final score 2530. Best for this visit; could not save.");
  await expect(page.locator("#score")).toHaveText("2530");
  await expect(page.locator("#best")).toHaveText("2530");
  await expect(page.locator("#state")).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(page.locator("#accepted")).toHaveText("Last accepted turn: —");
  await expect(page.locator("#primary")).toBeDisabled();
});

test("module evaluation alone has no session effects", async ({ page }) => {
  await page.goto("./");
  const before = await page.locator("main").innerHTML();
  const result = await page.evaluate(async () => {
    const files = await fetch("./").then(r => r.text());
    const shellPath = files.match(/src="([^"]+\.js)"/)![1];
    const shell = await fetch(shellPath).then(r => r.text());
    const modulePath = shell.match(/assets\/snake-[a-f0-9]+\.js/)![0];
    let listeners = 0, timers = 0, observers = 0;
    const add = EventTarget.prototype.addEventListener;
    const timeout = window.setTimeout;
    const observer = window.ResizeObserver;
    EventTarget.prototype.addEventListener = function(...args) {
      listeners++; return add.apply(this, args);
    };
    window.setTimeout = ((...args: Parameters<typeof setTimeout>) => {
      timers++; return timeout(...args);
    }) as typeof window.setTimeout;
    window.ResizeObserver = class extends observer {
      constructor(callback: ResizeObserverCallback) { observers++; super(callback); }
    };
    const storage = JSON.stringify(localStorage);
    try {
      await import(new URL(modulePath, document.baseURI).href + "?evaluation-only");
      return {listeners, timers, observers, storageUnchanged: storage === JSON.stringify(localStorage)};
    } finally {
      EventTarget.prototype.addEventListener = add;
      window.setTimeout = timeout;
      window.ResizeObserver = observer;
    }
  });
  expect(result).toEqual({listeners:0, timers:0, observers:0, storageUnchanged:true});
  expect(await page.locator("main").innerHTML()).toBe(before);
});

test("keyboard exclusions and native direction-button activation share one acknowledgement", async ({ page }) => {
  await page.goto("./#/games/snake");
  await page.clock.install();
  await page.locator("#primary").focus();
  await page.keyboard.press("Enter");
  const play = page.locator(".play");
  const acknowledgement = page.locator("#accepted");
  await page.keyboard.press("ArrowUp");
  await expect(acknowledgement).toContainText("input 1");
  // Repeat never becomes a second turn, even when that turn would be perpendicular.
  await play.dispatchEvent("keydown", {key:"ArrowLeft", repeat:true});
  await expect(acknowledgement).toContainText("input 1");
  await page.keyboard.press("ArrowLeft");
  await expect(acknowledgement).toContainText("input 2");
  await page.keyboard.press("ArrowDown");
  await expect(acknowledgement).toContainText("input 2");
  await page.locator("#reset").focus();
  await page.keyboard.press("ArrowDown");
  await expect(acknowledgement).toContainText("input 2");
  await page.evaluate(() => {
    const input=document.createElement("input");
    document.querySelector(".play")!.append(input);input.focus();
  });
  await page.keyboard.press("ArrowDown");
  await expect(acknowledgement).toContainText("input 2");
  await page.clock.runFor(400);
  await page.locator('[data-dir="down"]').focus();
  await page.keyboard.press("Enter");
  await expect(acknowledgement).toHaveText("Last accepted turn: Down · input 3");
  await page.clock.runFor(200);
  await page.locator('[data-dir="right"]').focus();
  await page.keyboard.press("Space");
  await expect(acknowledgement).toHaveText("Last accepted turn: Right · input 4");
  await expect(acknowledgement).not.toHaveAttribute("aria-live");
  expect(await acknowledgement.evaluate(node=>!!node.closest('[aria-live], [role="status"]'))).toBe(false);
});


test("storage notice and lifecycle share one publication without tick or input chatter", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw Error("denied"); };
    Storage.prototype.removeItem = () => { throw Error("denied"); };
    const descriptor = Object.getOwnPropertyDescriptor(Node.prototype, "textContent")!;
    const messages: string[] = [];
    Object.defineProperty(Node.prototype, "textContent", {
      ...descriptor,
      set(value: string) {
        descriptor.set!.call(this, value);
        if (this instanceof HTMLElement && this.id === "live") {
          messages.push(value);
          document.body.dataset.announcements = JSON.stringify(messages);
        }
      },
    });
  });
  await page.goto("./#/games/snake");
  await expect(page.locator("#live")).toHaveText("Ready. Start when ready. Saved best unavailable; scores work for this visit.");
  const messages = () => page.evaluate(() => JSON.parse(document.body.dataset.announcements!) as string[]);
  expect(await messages()).toHaveLength(1);
  await page.clock.install();
  await page.locator("#primary").click();
  await page.locator('[data-dir="down"]').click();
  await page.clock.runFor(200);
  expect(await messages()).toEqual([
    "Ready. Start when ready. Saved best unavailable; scores work for this visit.", "Running.",
  ]);
  await page.locator("#primary").click();
  await expect(page.locator("#live")).toHaveText("Paused — manual. Resume when ready.");
  await page.locator("#reset").click();
  await page.locator("#confirm-reset").click();
  const reset = "Reset for this visit; prior saved best may return on reload.";
  await expect(page.locator("#live")).toHaveText(reset);
  await page.locator("#reset").click();
  await page.locator("#confirm-reset").click();
  expect((await messages()).slice(-2)).toEqual([reset, reset]);
  await page.locator("#restart").click();
  await expect(page.locator("#live")).toHaveText("Ready. Start a new run.");
  const beforeLeave = await messages();
  await page.getByRole("link", { name: "Back to games" }).click();
  await page.clock.runFor(2000);
  expect(await messages()).toEqual(beforeLeave);
});

test("pause preserves a storage notice first observed during that transition", async ({ page }) => {
  // Inject the snapshot boundary; the real session still owns rendering and pause.
  await page.route("**/snake-*.js?*", async (route) => {
    const response = await route.fetch();
    const source = await response.text();
    const exported = /export \{ (\w+) as initialize \};/;
    expect(source).toMatch(exported);
    const body = source.replace(exported, (_all, name) => `
      export async function initialize(root, deps, scope) {
        const read = deps.scores.getSnapshot;
        deps.scores.getSnapshot = () => ({...read(), notice: document.body.dataset.fixtureNotice || ""});
        return ${name}(root, deps, scope);
      }
    `);
    await route.fulfill({ response, body, contentType: "text/javascript" });
  });
  await page.goto("./#/games/snake");
  await page.clock.install();
  await page.locator("#primary").click();
  await page.evaluate(() => { document.body.dataset.fixtureNotice = "Best for this visit; could not save."; });
  await page.locator("#primary").click();
  await expect(page.locator("#live")).toHaveText("Paused — manual. Resume when ready. Best for this visit; could not save.");
  await expect(page.locator("#storage")).toHaveText("Best for this visit; could not save.");
  await page.clock.runFor(1000);
  await expect(page.locator("#live")).toHaveText("Paused — manual. Resume when ready. Best for this visit; could not save.");
});
