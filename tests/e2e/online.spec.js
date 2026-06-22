import { expect, test } from '@playwright/test';

test('два браузера запускают комнату и получают одинаковое движение', async ({ browser }) => {
    const firstContext = await browser.newContext();
    const secondContext = await browser.newContext();
    const firstPage = await firstContext.newPage();
    const secondPage = await secondContext.newPage();

    await Promise.all([firstPage.goto('/'), secondPage.goto('/')]);
    await expect(firstPage.getByText('Сервер подключён')).toBeVisible();
    await expect(secondPage.getByText('Сервер подключён')).toBeVisible();

    await firstPage.getByRole('button', { name: 'Создать комнату' }).click();
    const waiting = firstPage.locator('.lobby-status');
    await expect(waiting).toContainText('Комната');
    const roomId = (await waiting.textContent()).match(/Комната\s+([A-Z0-9]+)/u)?.[1];
    expect(roomId).toBeTruthy();

    await secondPage.getByLabel('Код комнаты').fill(roomId);
    await secondPage.getByRole('button', { name: 'Войти' }).click();
    await expect(firstPage.locator('.game-hud')).toBeVisible();
    await expect(secondPage.locator('.game-hud')).toBeVisible();
    await expect(firstPage.locator('.hud-row')).toHaveCount(2);
    await expect(secondPage.locator('.hud-row')).toHaveCount(2);

    const readPlayerX = page => page.evaluate(() => {
        const scene = window.__METAL_SLUG_GAME__.scene.getScene('MainScene');
        return scene.entityRenderer.entities.find(entity => entity.id === 'player-1')?.x;
    });
    const before = await readPlayerX(firstPage);
    await firstPage.keyboard.down('KeyD');
    await firstPage.waitForTimeout(500);
    await firstPage.keyboard.up('KeyD');
    await firstPage.waitForTimeout(200);
    const [firstX, secondX] = await Promise.all([readPlayerX(firstPage), readPlayerX(secondPage)]);
    expect(firstX).toBeGreaterThan(before);
    expect(Math.abs(firstX - secondX)).toBeLessThan(2);

    await firstContext.close();
    await secondContext.close();
});
