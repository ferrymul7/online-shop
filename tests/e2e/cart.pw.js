async page => {
  const out = [];
  const log = (name, ok, detail = '') => out.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' (' + detail + ')' : ''}`);
  const badge = async () => (await page.getByRole('link', { name: /^Cart/ }).getAttribute('aria-label'));
  const stored = async () => page.evaluate(() => localStorage.getItem('sevenpetals.cart.v1'));
  const base = '__BASE_URL__';

  await page.goto(base + '/products/maison-crimson-blush');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  log('badge empty at start', (await badge()) === 'Cart', await badge());

  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.getByRole('status').filter({ hasText: 'added to your cart' }).waitFor();
  log('status message after add', true);
  await page.getByRole('button', { name: 'Add to cart' }).click();
  log('badge shows 2 after two adds', (await badge()) === 'Cart, 2 items', await badge());

  await page.goto(base + '/products/wildflower-whisper');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  log('badge shows 3 after adding a second product', (await badge()) === 'Cart, 3 items', await badge());

  const raw = await stored();
  const parsed = JSON.parse(raw);
  log('localStorage holds only ids and quantities',
    parsed.length === 2 && parsed.every(i => Object.keys(i).sort().join() === 'productId,qty'), raw);

  await page.reload();
  log('cart survives a reload', (await badge()) === 'Cart, 3 items', await badge());

  await page.goto(base + '/cart');
  await page.getByText('Subtotal').waitFor();
  const subtotal = async () => (await page.locator('strong').filter({ hasText: 'S$' }).first().innerText());
  log('cart page subtotal 2 x 120 + 198', (await subtotal()) === 'S$438.00', await subtotal());

  await page.getByLabel('Quantity of Maison Crimson Blush').selectOption('5');
  log('quantity change updates subtotal', (await subtotal()) === 'S$798.00', await subtotal());
  log('quantity change updates badge', (await badge()) === 'Cart, 6 items', await badge());

  await page.getByRole('button', { name: 'Remove Wildflower Whisper' }).click();
  log('remove updates subtotal', (await subtotal()) === 'S$600.00', await subtotal());

  // A product that is no longer listed (simulated with an unknown id)
  await page.evaluate(() => {
    const items = JSON.parse(localStorage.getItem('sevenpetals.cart.v1'));
    items.push({ productId: '99999999-9999-4999-8999-999999999999', qty: 1 });
    localStorage.setItem('sevenpetals.cart.v1', JSON.stringify(items));
  });
  await page.reload();
  await page.getByText('no longer available').waitFor();
  const checkoutLinks = await page.getByRole('link', { name: 'Check out' }).count();
  log('unavailable item blocks checkout', checkoutLinks === 0);
  await page.getByRole('button', { name: /Remove unavailable/ }).click();
  log('removing unavailable item restores checkout', (await page.getByRole('link', { name: 'Check out' }).count()) === 1);

  // Tampered storage is ignored
  await page.evaluate(() => localStorage.setItem('sevenpetals.cart.v1', '[{"productId":"x","qty":-4,"price":0}]'));
  await page.reload();
  await page.getByText('Your cart is empty').waitFor();
  log('tampered storage shows an empty cart', true);

  await page.evaluate(() => localStorage.clear());
  return out.join('\n');
}
