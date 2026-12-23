// Browser test of the owner admin (Requirements 1.4, 5.1–5.5, 6.4), run by
// scripts/test-e2e.sh admin. Needs E2E_OWNER_EMAIL, E2E_OWNER_PASSWORD (an owner
// in private.admins) and E2E_OTHER_EMAIL (a signed-up user who is not an owner,
// same password). It edits one product and restores it, adds a test product and
// hides it again. Run it only against a test backend.
async page => {
  const out = [];
  const log = (name, ok, detail = '') => out.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' (' + detail + ')' : ''}`);
  const base = '__BASE_URL__';
  const owner = { email: '__OWNER_EMAIL__', password: '__OWNER_PASSWORD__' };
  const other = '__OTHER_EMAIL__';
  const slug = 'maison-crimson-blush';
  const priceOnShop = async () => {
    await page.goto(base + '/products/' + slug);
    return (await page.locator('main p').filter({ hasText: /^S\$/ }).first().innerText()).trim();
  };
  const signIn = async (email, password) => {
    await page.goto(base + '/admin/sign-in');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
  };
  const signOut = async () => {
    await page.goto(base + '/admin');
    if (await page.getByRole('button', { name: 'Sign out' }).count()) {
      await page.getByRole('button', { name: 'Sign out' }).first().click();
      await page.waitForURL('**/admin/sign-in**');
    }
  };

  await page.context().clearCookies();
  await page.goto(base + '/admin');
  log('signed out: /admin goes to sign-in', page.url().includes('/admin/sign-in'), page.url());

  await signIn(owner.email, 'wrong-password-123');
  await page.getByRole('alert').filter({ hasText: 'Wrong email or password' }).waitFor();
  log('wrong password is refused', true);

  await signIn(other, owner.password);
  await page.waitForURL('**/admin/sign-in?reason=not_owner');
  log('signed-in non-owner is refused', (await page.getByText("can't manage the shop").count()) === 1);
  const exportAsOther = await page.request.get(base + '/admin/export');
  log('non-owner cannot download the CSV', exportAsOther.status() === 401, String(exportAsOther.status()));
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForURL('**/admin/sign-in');

  await signIn(owner.email, owner.password);
  await page.waitForURL(u => u.pathname === '/admin');
  await page.getByRole('heading', { name: 'Products' }).waitFor();
  const rows = await page.locator('tbody tr').count();
  log('owner sees every product, hidden ones too', rows >= 62, rows + ' rows');
  log('hidden product is marked', (await page.locator('tbody tr').filter({ hasText: 'hidden' }).count()) >= 1);

  // Shop photos load in the browser (bucket photos are served as stored)
  await page.goto(base + '/');
  const firstImg = page.locator('main li img').first();
  await firstImg.waitFor();
  await page.waitForFunction(() => { const i = document.querySelector('main li img'); return i && i.complete; });
  const ok = await firstImg.evaluate(img => img.naturalWidth > 0);
  log('shop photos load', ok, (await firstImg.getAttribute('src')) || '');

  // Edit a price, check the shop, restore it
  const before = await priceOnShop();
  await page.goto(base + '/admin');
  await page.getByRole('link', { name: 'Edit Maison Crimson Blush' }).click();
  const original = await page.getByLabel('Price (S$)').inputValue();
  await page.getByLabel('Price (S$)').fill('123.45');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('status').filter({ hasText: 'Saved' }).waitFor();
  const after = await priceOnShop();
  log('price change shows on the shop at once', after === 'S$123.45', `${before} -> ${after}`);
  await page.goto(base + '/admin');
  await page.getByRole('link', { name: 'Edit Maison Crimson Blush' }).click();
  await page.getByLabel('Price (S$)').fill('abc');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.locator('#price-error').waitFor();
  log('invalid price is refused with a field error', true);
  await page.getByLabel('Price (S$)').fill(original);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('status').filter({ hasText: 'Saved' }).waitFor();
  log('price restored', (await priceOnShop()) === before, await priceOnShop());

  // Hide and show
  await page.goto(base + '/admin');
  await page.getByRole('button', { name: 'Hide Maison Crimson Blush' }).click();
  await page.getByRole('button', { name: 'Show Maison Crimson Blush' }).waitFor();
  const hiddenStatus = (await page.request.get(base + '/products/' + slug)).status();
  log('hidden product disappears from the shop', hiddenStatus === 404, String(hiddenStatus));
  await page.getByRole('button', { name: 'Show Maison Crimson Blush' }).click();
  await page.getByRole('button', { name: 'Hide Maison Crimson Blush' }).waitFor();
  const shownStatus = (await page.request.get(base + '/products/' + slug)).status();
  log('shown again', shownStatus === 200, String(shownStatus));

  // Reorder: move the second product up, then back
  const names = async () => (await page.locator('tbody tr td:nth-child(2)').allInnerTexts()).map(t => t.replace(' hidden', '').trim());
  const first = (await names())[0];
  const second = (await names())[1];
  await page.getByRole('button', { name: `Move ${second} up` }).first().click();
  await page.waitForFunction(n => (document.querySelector('tbody tr td:nth-child(2)')?.textContent || '').trim().startsWith(n), second, { timeout: 20000 }).catch(() => {});
  const moved = await names();
  await page.goto(base + '/');
  const shopFirst = (await page.locator('main li h2').first().innerText()).trim();
  log('move up changes the order in admin and on the shop', moved[0] === second && moved[1] === first && shopFirst === second, `${moved[0]} / shop: ${shopFirst}`);
  await page.goto(base + '/admin');
  await page.getByRole('button', { name: `Move ${second} down` }).first().click();
  await page.waitForFunction(n => (document.querySelector('tbody tr td:nth-child(2)')?.textContent || '').trim().startsWith(n), first, { timeout: 20000 }).catch(() => {});
  log('move back restores the order', (await names())[0] === first);

  // Add a product (hidden), then check it and clean up by hiding
  const testName = 'E2E Test Bouquet ' + Date.now();
  await page.goto(base + '/admin/products/new');
  await page.getByLabel('Name').fill(testName);
  await page.getByLabel('Price (S$)').fill('S$1,050');
  await page.getByLabel('Show on the shop').uncheck();
  await page.getByRole('button', { name: 'Add product' }).click();
  await page.waitForURL('**/admin?saved=**');
  const newSlug = decodeURIComponent(new URL(page.url()).searchParams.get('saved') || '');
  log('new product is added with a slug from its name', newSlug.startsWith('e2e-test-bouquet-'), newSlug);
  log('new hidden product is not on the shop', (await page.request.get(base + '/products/' + newSlug)).status() === 404);
  // Photo upload on the new (hidden) product
  await page.goto(base + '/admin');
  await page.getByRole('link', { name: 'Edit ' + testName }).click();
  const fake = { name: 'not-a-photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('<html>not an image</html>') };
  await page.getByLabel(/New photo/).setInputFiles(fake);
  await page.getByRole('button', { name: 'Upload photo' }).click();
  await page.getByRole('alert').filter({ hasText: 'JPEG, PNG or WebP' }).waitFor();
  log('a non-image named .jpg is refused', true);
  // 2x2 PNG
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64');
  await page.getByLabel(/New photo/).setInputFiles({ name: 'tiny.png', mimeType: 'image/png', buffer: png });
  await page.getByRole('button', { name: 'Upload photo' }).click();
  await page.getByRole('status').filter({ hasText: 'Photo saved' }).waitFor();
  const csvAfterUpload = await (await page.request.get(base + '/admin/export')).text();
  const photoLine = csvAfterUpload.split('\r\n').find(l => l.includes(newSlug)) || '';
  const photoPath = (photoLine.match(/\/photos\/products\/[a-z0-9-]+-[0-9a-f]{10}\.(?:webp|jpg|png)/) || [''])[0];
  const served = photoPath ? await page.request.get(base + photoPath) : null;
  log('uploaded photo is resized, stored and served from the bucket',
    !!served && served.status() === 200 && /^image\/(webp|jpeg)$/.test(served.headers()['content-type'] || ''),
    photoPath + ' ' + (served ? served.status() + ' ' + served.headers()['content-type'] : 'no path'));
  const thumb = page.locator('img[alt="Current photo"]');
  await thumb.waitFor();
  const loaded = await thumb.evaluate(img => img.complete && img.naturalWidth > 0);
  log('edit page shows the new photo', loaded && ((await thumb.getAttribute('src')) || '').startsWith('/photos/products/'), await thumb.getAttribute('src'));
  out.push('CLEANUP_PHOTO ' + photoPath);

  await page.goto(base + '/admin/products/new');
  await page.getByLabel('Name').fill('Duplicate');
  await page.getByLabel('Price (S$)').fill('10');
  await page.getByLabel('Web address').fill(slug);
  await page.getByRole('button', { name: 'Add product' }).click();
  await page.locator('#slug-error').filter({ hasText: 'already uses' }).waitFor();
  log('duplicate web address is refused', true);

  // CSV export
  const csv = await page.request.get(base + '/admin/export');
  const body = await csv.text();
  log('owner downloads the CSV',
    csv.status() === 200 && (csv.headers()['content-type'] || '').startsWith('text/csv') && body.includes('slug,name') && body.includes(newSlug),
    `${csv.status()} ${body.split('\r\n').length - 2} rows`);

  await signOut();
  await page.goto(base + '/admin');
  log('after sign-out /admin goes to sign-in', page.url().includes('/admin/sign-in'));
  out.push('CLEANUP ' + newSlug);
  return out.join('\n');
}
