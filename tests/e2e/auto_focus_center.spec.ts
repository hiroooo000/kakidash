import { test, expect } from '@playwright/test';

test.describe('Auto-Focus on Center Node', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
  });

  test('should focus the node closest to the viewport center when pressing an arrow key without selection', async ({
    page,
  }) => {
    const container = page.locator('#mindmap-container');
    const targetNode = page.locator('.mindmap-node').filter({ hasText: 'GrandChild 1.1' });
    await expect(targetNode).toBeVisible();

    const containerBox = await container.boundingBox();
    const targetBox = await targetNode.boundingBox();
    expect(containerBox).not.toBeNull();
    expect(targetBox).not.toBeNull();

    const containerCenterX = containerBox!.x + containerBox!.width / 2;
    const containerCenterY = containerBox!.y + containerBox!.height / 2;
    const targetCenterX = targetBox!.x + targetBox!.width / 2;
    const targetCenterY = targetBox!.y + targetBox!.height / 2;

    const dx = containerCenterX - targetCenterX;
    const dy = containerCenterY - targetCenterY;

    // Drag background from an empty corner to pan GrandChild 1.1 to viewport center
    const startX = containerBox!.x + 20;
    const startY = containerBox!.y + 20;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + dx, startY + dy, { steps: 10 });
    await page.mouse.up();

    // Wait for smooth pan animation to settle near viewport center
    await expect(async () => {
      const box = await targetNode.boundingBox();
      expect(box).not.toBeNull();
      const cx = box!.x + box!.width / 2;
      const cy = box!.y + box!.height / 2;
      expect(Math.abs(cx - containerCenterX)).toBeLessThan(20);
      expect(Math.abs(cy - containerCenterY)).toBeLessThan(20);
    }).toPass();

    // Click empty background to clear any selection
    await page.mouse.click(startX, startY);
    await expect(page.locator('.mindmap-node[data-selected="true"]')).toHaveCount(0);

    // Press ArrowDown with no selection -> GrandChild 1.1 (closest to center) should be selected
    await page.keyboard.press('ArrowDown');

    const selected = page.locator('.mindmap-node[data-selected="true"]');
    await expect(selected).toHaveCount(1);
    await expect(selected).toHaveText('GrandChild 1.1');
  });
});
