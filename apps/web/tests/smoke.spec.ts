import { expect, test } from "@playwright/test"

test("landing renders with zero console errors", async ({ page }) => {
	const errors: string[] = []
	page.on("console", (msg) => {
		if (msg.type() === "error") errors.push(msg.text())
	})
	page.on("pageerror", (err) => errors.push(String(err)))

	await page.goto("/")
	await expect(page.getByTestId("hero")).toBeVisible()
	await expect(page.getByTestId("hero-cli")).toContainText("shadcn")

	// shader theme switcher retokens the hero
	await page.getByTestId("hero-theme-switcher").getByText("Sapphire").click()
	await expect(page.getByTestId("hero")).toHaveAttribute("data-preset", "sapphire")

	// ⌘K opens search, enter navigates
	await page.keyboard.press("Control+k")
	await page.getByTestId("search-input").fill("dither")
	await page.getByTestId("search-result-bayer-dither").click()
	await expect(page).toHaveURL(/\/docs\/bayer-dither/)

	expect(errors, `console errors: ${errors.join(" | ")}`).toEqual([])
})

test("docs detail: playground sliders update live JSX", async ({ page }) => {
	await page.goto("/docs/ribbed-glass")
	await expect(page.getByTestId("doc-detail")).toBeVisible()
	await expect(page.getByTestId("props-table")).toBeVisible()

	await page.getByTestId("control-ribCount").fill("36")
	await expect(page.getByTestId("playground-snippet")).toContainText("ribCount={36}")

	// viewport toggle
	await page.getByTestId("viewport-mobile").click()
	await expect(page.locator("[data-viewport='mobile']")).toBeVisible()

	// copy AI prompt button exists
	await expect(page.getByTestId("copy-ai-prompt")).toBeVisible()
})

test("clean preview surface has no console errors", async ({ page }) => {
	const errors: string[] = []
	page.on("console", (msg) => {
		if (msg.type() === "error") errors.push(msg.text())
	})
	page.on("pageerror", (err) => errors.push(String(err)))
	await page.goto("/preview/fold-starter")
	await expect(page.getByTestId("preview-surface")).toBeVisible()
	await expect(page.getByTestId("preview-surface")).toContainText("Fold Starter")
	expect(errors).toEqual([])
})

test("404 page renders for unknown routes", async ({ page }) => {
	const res = await page.goto("/nonexistent-route")
	expect(res?.status()).toBe(404)
	await expect(page.getByTestId("not-found")).toBeVisible()
})
