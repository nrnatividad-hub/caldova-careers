import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Derive the expected posting count from the job content collection so this
// assertion stays correct as roles are added or removed.
const jobsDir = fileURLToPath(new URL('../src/content/jobs', import.meta.url));
const expectedRoleCount = readdirSync(jobsDir).filter((f) => f.endsWith('.md')).length;

test.describe('Open roles listing', () => {
    test('shows the roles grid with all postings', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('heading', { name: 'Open roles' })).toBeVisible();

        const grid = page.getByTestId('roles-grid');
        await expect(grid).toBeVisible();
        await expect(page.getByTestId('role-card')).toHaveCount(expectedRoleCount);
    });

    test('links through to a role detail page', async ({ page }) => {
        await page.goto('/');
        const firstCard = page.getByTestId('role-card').first();
        const title = await firstCard.getByTestId('role-title').textContent();
        await firstCard.click();
        await expect(page.getByTestId('role-detail-title')).toHaveText(title!.trim());
        await expect(page.getByTestId('apply-form')).toBeVisible();
    });

    for (const { title, location } of [
        { title: 'Senior Frontend Engineer', location: 'Remote (US & Canada)' },
        { title: 'Financial Analyst', location: 'Woodinville, WA, USA' },
    ]) {
        test(`shows ${title} location on the card and detail page`, async ({ page }) => {
            await page.goto('/');
            const card = page.getByTestId('role-card').filter({
                has: page.getByRole('heading', { name: title, exact: true }),
            });

            await expect(card).toBeVisible();
            await expect(card.getByTestId('role-location')).toHaveText(location);
            await card.click();
            await expect(page.getByText(location, { exact: true })).toBeVisible();
        });
    }

    test('has no automatically detectable accessibility violations', async ({ page }) => {
        await page.goto('/');
        const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa'])
            .analyze();
        expect(results.violations).toEqual([]);
    });

    test('filters roles by department', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('department-filter').selectOption('Finance');

        await expect(page.locator('[data-testid="role-card"]:not([hidden])')).toHaveCount(2);
        await expect(page.getByText('Financial Analyst', { exact: true })).toBeVisible();
        await expect(page.getByText('Financial Reconciliation Specialist', { exact: true })).toBeVisible();
    });

    test('filters roles by location', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('location-filter').selectOption('Woodinville, WA, USA');

        await expect(page.locator('[data-testid="role-card"]:not([hidden])')).toHaveCount(3);
        const visibleLocations = page.locator(
            '[data-testid="role-card"]:not([hidden]) [data-testid="role-location"]',
        );
        await expect(visibleLocations).toHaveCount(3);
        for (const location of await visibleLocations.allTextContents()) {
            expect(location).toBe('Woodinville, WA, USA');
        }
    });

    test('combines department and location filters', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('department-filter').selectOption('Technology');
        await page.getByTestId('location-filter').selectOption('Remote (US & Canada)');

        await expect(page.locator('[data-testid="role-card"]:not([hidden])')).toHaveCount(2);
    });

    test('reset restores all roles', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('department-filter').selectOption('Technology');
        await page.getByTestId('location-filter').selectOption('Helsinki, Finland');
        await expect(page.getByTestId('filter-empty-state')).toBeVisible();

        await page.getByTestId('filter-reset').click();

        await expect(page.getByTestId('department-filter')).toHaveValue('');
        await expect(page.getByTestId('location-filter')).toHaveValue('');
        await expect(page.locator('[data-testid="role-card"]:not([hidden])')).toHaveCount(
            expectedRoleCount,
        );
        await expect(page.getByTestId('filter-empty-state')).toBeHidden();
    });

    test('shows an empty state when filters have no match', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('department-filter').selectOption('Technology');
        await page.getByTestId('location-filter').selectOption('Helsinki, Finland');

        await expect(page.getByTestId('filter-empty-state')).toBeVisible();
        await expect(page.getByTestId('empty-state-text')).toHaveText(
            'No roles match these filters. Try a different department or location.',
        );
        await expect(page.locator('[data-testid="role-card"]:not([hidden])')).toHaveCount(0);
    });
});
