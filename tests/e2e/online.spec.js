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
    await firstPage.getByRole('button', { name: /Marco Rossi/u }).click();
    await firstPage.getByRole('button', { name: 'Продолжить' }).click();
    const waiting = firstPage.locator('.lobby-status');
    await expect(waiting).toContainText('Комната');
    const roomId = (await waiting.textContent()).match(/Комната\s+([A-Z0-9]+)/u)?.[1];
    expect(roomId).toBeTruthy();

    await secondPage.getByLabel('Код комнаты').fill(roomId);
    await secondPage.getByRole('button', { name: 'Войти' }).click();
    await secondPage.getByRole('button', { name: /Tarma Roving/u }).click();
    await secondPage.getByRole('button', { name: 'Продолжить' }).click();
    await expect(firstPage.locator('.game-hud')).toBeVisible();
    await expect(secondPage.locator('.game-hud')).toBeVisible();
    await expect(firstPage.locator('.hud-row')).toHaveCount(2);
    await expect(secondPage.locator('.hud-row')).toHaveCount(2);

    const readPlayerProfiles = page => page.evaluate(() => {
        const scene = window.__METAL_SLUG_GAME__.scene.getScene('MainScene');
        return Object.fromEntries(
            scene.entityRenderer.entities
                .filter(entity => entity.id.startsWith('player-'))
                .map(entity => [entity.id, entity.visualProfileId]),
        );
    });
    const [firstProfiles, secondProfiles] = await Promise.all([
        readPlayerProfiles(firstPage),
        readPlayerProfiles(secondPage),
    ]);
    expect(firstProfiles).toEqual({
        'player-1': 'commando',
        'player-2': 'commando-tarma',
    });
    expect(secondProfiles).toEqual(firstProfiles);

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

test('одиночная игра запускает выбранного Tarma и запоминает выбор', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Играть одному' }).click();
    await page.getByRole('button', { name: /Tarma Roving/u }).click();
    await page.getByRole('button', { name: 'Продолжить' }).click();

    await expect(page.locator('.game-hud')).toBeVisible();
    await expect(page.locator('.hud-row')).toHaveCount(1);

    const selection = await page.evaluate(() => {
        const scene = window.__METAL_SLUG_GAME__.scene.getScene('MainScene');
        return {
            savedCharacterId: localStorage.getItem('metal-slug-character'),
            visualProfileId: scene.entityRenderer.entities
                .find(entity => entity.id === 'player-1')?.visualProfileId,
        };
    });
    expect(selection).toEqual({
        savedCharacterId: 'player2',
        visualProfileId: 'commando-tarma',
    });
});
