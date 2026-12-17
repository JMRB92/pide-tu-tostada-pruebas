import { test, expect } from '@playwright/test';

const center = 'tostada-e2e';
const email = 'e2e-admin@tostada.test';
const password = 'E2e-test-password-123!';

async function loginManagement(page) {
  await page.goto(`/gestion/?centro=${center}`);
  await expect(page.getByRole('heading', { name: 'Acceso a Gestión' })).toBeVisible();
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('button', { name: 'Escanear QR' })).toBeVisible({ timeout: 20_000 });
}

test('alumnado selecciona centro y muestra el acceso protegido en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/alumnado/');
  await expect(page.getByRole('heading', { name: 'Selecciona tu cafetería' })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Centro E2E' }).click();
  await expect(page.getByRole('heading', { name: 'Acceso al alumnado' })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#accessCode')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cambiar centro' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});

test('gestión autentica al responsable y conserva el diseño en móvil, tablet y escritorio', async ({ page }) => {
  await loginManagement(page);
  for (const viewport of [{ width: 390, height: 844 }, { width: 820, height: 1180 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    await expect(page.locator('header')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `desbordamiento horizontal en ${viewport.width}px`).toBe(false);
  }
});

test('la cámara muestra un error controlado cuando el navegador deniega el permiso', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: () => Promise.reject(Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })) }
    });
  });
  await loginManagement(page);
  await page.getByRole('button', { name: 'Escanear QR' }).click();
  await page.getByRole('button', { name: 'Activar cámara' }).click();
  await expect(page.locator('#toast')).toBeVisible();
  await expect(page.locator('#video')).toBeHidden();
});

test('la cámara se activa con permiso concedido y puede detenerse', async ({ context, page }) => {
  await context.grantPermissions(['camera'], { origin: 'http://127.0.0.1:4173' });
  await loginManagement(page);
  await page.getByRole('button', { name: 'Escanear QR' }).click();
  await page.getByRole('button', { name: 'Activar cámara' }).click();
  await expect(page.locator('#video')).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Detener' }).click();
  await expect(page.locator('#video')).toBeHidden();
});

test('el QR cargado desde imagen pasa por el decodificador local', async ({ page }) => {
  await loginManagement(page);
  await page.getByRole('button', { name: 'Escanear QR' }).click();
  const payload = `TOSTADA2:${center}:0123456789abcdef0123456789abcdef`;
  const dataUrl = await page.evaluate(value => {
    const holder = document.createElement('div');
    new window.QRCode(holder, { text: value, width: 600, height: 600 });
    return holder.querySelector('canvas').toDataURL('image/png');
  }, payload);
  const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
  await page.locator('#qrImage').setInputFiles({ name: 'pedido-qr.png', mimeType: 'image/png', buffer });
  await expect(page.locator('#toast')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('#toast')).toContainText('Pedido no disponible.');
});
