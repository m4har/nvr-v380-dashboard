import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const outDir = path.join(process.cwd(), "docs/screenshots");

test.beforeAll(() => {
  fs.mkdirSync(outDir, { recursive: true });
});

test("landing page capture", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Record cameras on your server" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.screenshot({
    path: path.join(outDir, "landing.png"),
    fullPage: true,
  });
});

test("login page capture", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "NVR" })).toBeVisible();
  await page.screenshot({
    path: path.join(outDir, "login.png"),
    fullPage: true,
  });
});
