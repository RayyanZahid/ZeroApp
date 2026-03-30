import { test, expect } from '@playwright/test';

test.describe('User sees glass greeting card and navigates to cockpit', () => {
  test('completes the full journey', async ({ page }) => {
    // Step 1: Open the app at the cockpit (no tools open)
    // The app loads at / which renders the EncliviaCockpit with cockpit-bg when no tools are open
    await page.goto('/', { waitUntil: 'networkidle' });

    // Wait for the loading state ("Loading Enclivia...") to disappear
    await expect(page.getByText('Loading Enclivia...')).toBeHidden({ timeout: 15000 });

    // Verify cockpit-bg class is applied (dot-grid background + indigo radial glow)
    const cockpitBg = page.locator('.cockpit-bg');
    await expect(cockpitBg).toBeVisible();

    // Step 2: Observe the glass greeting card in the center
    // The Glass component renders a div with rounded-2xl class containing blur backdrop
    const glassCard = page.locator('.rounded-2xl').first();
    await expect(glassCard).toBeVisible();

    // Verify the card has backdrop-filter blur styling (glass effect)
    await expect(glassCard).toHaveCSS('backdrop-filter', /blur/);

    // Step 3: Verify the greeting heading uses correct type scale (text-2xl)
    // The greeting is a time-based message: "Good morning", "Good afternoon", or "Good evening"
    const greetingHeading = page.getByRole('heading', { level: 1 });
    await expect(greetingHeading).toBeVisible();
    await expect(greetingHeading).toHaveClass(/text-2xl/);
    await expect(greetingHeading).toHaveText(/Good (morning|afternoon|evening)/);

    // Step 4: Verify summary meta text uses text-xs
    // The paragraph shows vault item count and state entry count
    const summaryText = page.locator('p.text-xs');
    await expect(summaryText).toBeVisible();
    await expect(summaryText).toHaveText(/\d+ vault items/);
    await expect(summaryText).toHaveText(/\d+ state entries/);

    // Step 5: Click the 'Open cockpit' CTA button
    // Note: if there are pending changes, the button text differs — we target 'Open cockpit'
    const ctaButton = page.getByRole('button', { name: 'Open cockpit' });
    await expect(ctaButton).toBeVisible();
    await ctaButton.click();

    // After clicking, the cockpit transitions to home view
    // Verify the 2-column grid layout (3fr/2fr) appears on the home view
    const homeGrid = page.locator('.grid.grid-cols-1.lg\\:grid-cols-\\[3fr_2fr\\]');
    await expect(homeGrid).toBeVisible({ timeout: 5000 });

    // Verify "Priorities" section is in the primary column
    await expect(page.getByText('Priorities', { exact: true })).toBeVisible();

    // Verify "Recommended Next Actions" section is in the secondary column
    await expect(page.getByText('Recommended Next Actions')).toBeVisible();

    // Verify the Back button appeared (indicating we're in a sub-view)
    await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();
  });
});
