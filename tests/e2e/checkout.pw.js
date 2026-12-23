// Browser test of the checkout form (Requirements 3.1, 3.2, 4.1, 4.5), run by
// scripts/test-checkout-e2e.sh. Expects the Turnstile test site key that always
// passes (1x00000000000000000000AA) and an order route that accepts its token
// (test secret, or ORDER_EMAIL_MODE=dry-run on preview). A failed send is
// simulated by intercepting the request; the second submit goes to the real route.
async page => {
  const out = [];
  const log = (name, ok, detail = '') => out.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' (' + detail + ')' : ''}`);
  const base = '__BASE_URL__';
  const cartKey = 'sevenpetals.cart.v1';

  await page.goto(base + '/checkout');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByText('Your cart is empty').waitFor();
  log('empty cart shows a message instead of the form', (await page.locator('form').count()) === 0);

  await page.goto(base + '/products/maison-crimson-blush');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto(base + '/cart');
  await page.getByRole('link', { name: 'Check out' }).click();
  await page.waitForURL('**/checkout');
  await page.getByRole('heading', { name: 'Your order' }).waitFor();
  const summary = await page.getByRole('complementary', { name: 'Order summary' }).innerText();
  log('summary lists the cart', summary.includes('Maison Crimson Blush × 2') && summary.includes('S$240.00'), summary.replace(/\n/g, ' | '));

  const fields = ['Name', 'WhatsApp or Phone', 'Email', 'Delivery date', 'Delivery address, with postal code', 'Gift message (optional)'];
  const missing = [];
  for (const f of fields) if ((await page.getByLabel(f, { exact: true }).count()) !== 1) missing.push(f);
  log('form has every field from Requirement 3.1', missing.length === 0, missing.join(', '));

  const honeypot = page.locator('input[name="sp_extra"]');
  const box = await honeypot.boundingBox();
  log('honeypot is present but off-screen', (await honeypot.count()) === 1 && box !== null && box.x < 0, JSON.stringify(box));
  log('honeypot is not reachable with Tab', (await honeypot.getAttribute('tabindex')) === '-1');

  const tokenInput = page.locator('input[name="cf-turnstile-response"]');
  await page.waitForFunction(() => {
    const i = document.querySelector('input[name="cf-turnstile-response"]');
    return i && i.value.length > 0;
  }, null, { timeout: 20000 });
  log('Turnstile widget renders and issues a token', (await tokenInput.inputValue()).includes('DUMMY'), await tokenInput.inputValue());

  // Empty submit: browser-side validation, focus on the first error, no request sent
  let orderRequests = 0;
  page.on('request', r => { if (r.url().endsWith('/api/order')) orderRequests++; });
  await page.getByRole('button', { name: 'Place order' }).click();
  const nameError = page.locator('#name-error');
  await nameError.waitFor();
  const focused = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('name'));
  log('empty submit shows field errors and focuses the first one', focused === 'name', 'focused=' + focused);
  log('empty submit sends nothing', orderRequests === 0);
  log('invalid fields are marked aria-invalid', (await page.locator('[aria-invalid="true"]').count()) === 5);

  // Bad values
  await page.getByLabel('Name', { exact: true }).fill('Tan Mei Ling');
  await page.getByLabel('WhatsApp or Phone', { exact: true }).fill('12');
  await page.getByLabel('Email', { exact: true }).fill('meiling@');
  await page.getByLabel('Delivery address, with postal code', { exact: true }).fill('10 Sample Road');
  await page.getByRole('button', { name: 'Place order' }).click();
  await page.locator('#phone-error').waitFor();
  const errs = await page.locator('[id$="-error"]').allInnerTexts();
  log('bad phone, email, postal code and missing date are reported', errs.length === 4, errs.join(' | '));

  // Past date
  const today = await page.getByLabel('Delivery date', { exact: true }).getAttribute('min');
  log('date picker starts at today (Singapore)', /^\d{4}-\d{2}-\d{2}$/.test(today || ''), today);

  // Valid order
  await page.getByLabel('WhatsApp or Phone', { exact: true }).fill('9123 4567');
  await page.getByLabel('Email', { exact: true }).fill('meiling@example.sg');
  await page.getByLabel('Delivery date', { exact: true }).fill(today);
  await page.getByLabel('Delivery address, with postal code', { exact: true }).fill('10 Sample Road, Singapore 123456');
  await page.getByLabel('Gift message (optional)', { exact: true }).fill('Happy birthday!');
  // 1. Simulated email failure (502): cart and typed values are kept, widget reset
  await page.route('**/api/order', route => route.fulfill({
    status: 502, contentType: 'application/json',
    body: JSON.stringify({ ok: false, error: 'send_failed', message: "We couldn't send your order. Your cart is saved." }),
  }));
  const requestPromise = page.waitForRequest(r => r.url().endsWith('/api/order') && r.method() === 'POST');
  await page.getByRole('button', { name: 'Place order' }).click();
  const req = await requestPromise;
  const body = JSON.parse(req.postData() || '{}');
  const keys = Object.keys(body).sort().join(',');
  log('valid order posts the agreed JSON shape', keys === 'company,customer,items,turnstileToken', keys);
  log('request carries ids and quantities only, no prices',
    body.items && body.items.length === 1 && Object.keys(body.items[0]).sort().join(',') === 'productId,qty' && body.items[0].qty === 2,
    JSON.stringify(body.items));
  log('request carries the Turnstile token and an empty honeypot', body.turnstileToken.includes('DUMMY') && body.company === '');
  await page.getByRole('alert').filter({ hasText: /couldn/i }).first().waitFor({ timeout: 15000 });
  log('failed send shows the error', true);
  const cart = await page.evaluate(k => localStorage.getItem(k), cartKey);
  log('failed send keeps the cart (Requirement 3.7)', cart !== null && cart.includes('"qty":2'));
  log('form keeps what the customer typed', (await page.getByLabel('Name', { exact: true }).inputValue()) === 'Tan Mei Ling');
  await page.waitForFunction(() => {
    const i = document.querySelector('input[name="cf-turnstile-response"]');
    return i && i.value.length > 0;
  }, null, { timeout: 20000 });
  log('widget is reset and issues a fresh token after the attempt', true);
  await page.unroute('**/api/order');

  // 2. Real route: success
  const responsePromise = page.waitForResponse(r => r.url().endsWith('/api/order'));
  await page.getByRole('button', { name: 'Place order' }).click();
  const res = await responsePromise;
  const result = await res.json();
  log('order route accepts the order', res.status() === 200 && result.ok === true, res.status() + ' ' + JSON.stringify(result).slice(0, 160));
  log('route re-prices from the database', result.ok && result.summary.totalCents === 24000 && result.summary.lines[0].unitCents === 12000);
  await page.getByRole('heading', { name: /Thank you, Tan Mei Ling/ }).waitFor();
  const confirmation = await page.locator('section').filter({ hasText: 'Thank you' }).innerText();
  log('confirmation shows reference, total and payment note',
    /SP-\d{6}-[2-9A-Z]{4}/.test(confirmation) && confirmation.includes('S$240.00') && confirmation.includes('Payment method will be communicated'),
    confirmation.replace(/\n/g, ' | ').slice(0, 200));
  const after = await page.evaluate(k => localStorage.getItem(k), cartKey);
  log('cart is cleared only after success (Requirement 3.6)', after === null);
  log('header badge shows an empty cart', (await page.getByRole('link', { name: /^Cart/ }).getAttribute('aria-label')) === 'Cart');

  await page.evaluate(() => localStorage.clear());
  return out.join('\n');
}
