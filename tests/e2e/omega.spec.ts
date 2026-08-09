import { expect, test, type Page } from "@playwright/test";

async function navigate(page: Page, id: string) {
  const nav = page.locator(`[data-nav="${id}"]`);
  if ((page.viewportSize()?.width ?? 1280) <= 820) await page.getByRole("button", { name: "打开导航" }).click();
  await nav.scrollIntoViewIfNeeded();
  await nav.click();
  await expect(page.locator(`[data-view="${id}"]`)).toBeVisible();
}

test("loads the complete control plane without browser errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", (error) => errors.push(error.message));
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByText("OMEGA 9.5", { exact: false }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /从意图，到证据/ })).toBeVisible();
  await expect(page.locator("[data-view=mission-control]")).toBeVisible();
  await expect(page.locator(".mission-card")).toHaveCount(3);
  expect(errors).toEqual([]);
});

test("runs a full autonomous mission with bounded retry evidence", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "新建自主任务" }).click();
  await page.getByTestId("mission-title").fill("E2E autonomous evidence portal");
  await page.getByTestId("mission-objective").fill("Build a responsive tenant-safe evidence portal, verify every boundary, recover from a transient dependency failure, and prepare a reversible synthetic canary.");
  await page.getByTestId("failure-mode").selectOption("transient");
  const responsePromise = page.waitForResponse((response) => response.url().includes("/api/orchestrate") && response.request().method() === "POST");
  await page.getByRole("button", { name: "启动自主任务" }).click();
  expect((await responsePromise).status()).toBe(201);
  await expect(page.getByTestId("toast")).toContainText("自主任务已完成");
  await expect(page.locator(".mission-card").filter({ hasText: "E2E autonomous evidence portal" })).toContainText("complete");
});

test("blocks prompt injection in the interactive policy lab", async ({ page }) => {
  await page.goto("/");
  await navigate(page, "security-center");
  await page.getByRole("button", { name: "提示注入" }).click();
  await page.getByRole("button", { name: "执行策略判定" }).click();
  await expect(page.getByTestId("toast")).toContainText("deny");
  await expect(page.locator(".decision-list article").first()).toContainText("PROMPT-001");
});

test("injects, contains, and auto-recovers a synthetic failure", async ({ page }) => {
  await page.goto("/");
  await navigate(page, "chaos-lab");
  await page.getByTestId("chaos-scenario-queue-duplicate").click();
  const responsePromise = page.waitForResponse((response) => response.url().includes("/api/chaos") && response.request().method() === "POST");
  await page.getByTestId("run-chaos").click();
  expect((await responsePromise).status()).toBe(201);
  await expect(page.getByTestId("toast")).toContainText("recovered");
  await expect(page.locator(".last-chaos")).toContainText("recovered");
});

test("detects event tampering and verifies the canonical ledger through the API", async ({ page }) => {
  await page.goto("/");
  await navigate(page, "audit-replay");
  await expect(page.getByText("VALID", { exact: true })).toBeVisible();
  await page.getByTestId("tamper-test").click();
  await expect(page.getByText(/成功：检测到 .* 个链完整性问题/)).toBeVisible();
  const responsePromise = page.waitForResponse((response) => response.url().includes("/api/events"));
  await page.getByRole("button", { name: "API 验证" }).click();
  expect((await responsePromise).status()).toBe(200);
  await expect(page.getByTestId("toast")).toContainText("远程账本验证通过");
});

test("persists workspace theme across reload", async ({ page }) => {
  await page.goto("/");
  await navigate(page, "settings");
  await page.getByRole("button", { name: "明亮" }).click();
  await expect(page.locator(".omega-app")).toHaveClass(/theme-light/);
  await page.reload();
  await expect(page.locator(".omega-app")).toHaveClass(/theme-light/);
  await expect(page.locator("[data-view=settings]")).toBeVisible();
});

test("opens views through the keyboard command palette", async ({ page }) => {
  await page.goto("/");
  if ((page.viewportSize()?.width ?? 1280) <= 820) await page.locator(".view-header-mobile .icon-button").click();
  else await page.locator(".command-trigger").click();
  await expect(page.getByRole("dialog", { name: "命令面板" })).toBeVisible();
  await page.getByLabel("搜索命令").fill("服务拓扑");
  await page.getByRole("dialog", { name: "命令面板" }).getByRole("button", { name: /服务拓扑/ }).click();
  await expect(page.locator("[data-view=service-graph]")).toBeVisible();
});

test("models a reversible release rollback without production mutation", async ({ page }) => {
  await page.goto("/");
  await navigate(page, "release-train");
  await page.getByTestId("rollback-release").click();
  await expect(page.locator("[data-view=release-train]")).toContainText("rolled-back");
  await expect(page.locator("[data-view=release-train]")).toContainText("真实生产推广保持在授权边界之外");
});

test("enforces API validation and body limits", async ({ request }) => {
  const invalid = await request.post("/api/orchestrate", { data: { title: "missing contract" } });
  expect(invalid.status()).toBe(422);
  expect((await invalid.json()).error.code).toBe("VALIDATION_ERROR");
  const oversized = await request.post("/api/orchestrate", { headers: { "content-type": "application/json" }, data: { tenantId: "tenant-a", role: "owner", title: "Oversized", objective: "x".repeat(17_000), risk: "low" } });
  expect(oversized.status()).toBe(413);
});

test("keeps the application within the responsive viewport", async ({ page }) => {
  await page.goto("/");
  const dimensions = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1);
  await navigate(page, "observability");
  const after = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
  expect(after.scrollWidth).toBeLessThanOrEqual(after.clientWidth + 1);
});
