/** Two people using the app at the same time, in a real browser. Needs Playwright. SHOTS=<dir> saves screenshots, DARK=1 uses dark colours. */
const test = require('node:test'), assert = require('node:assert');
const { chromium } = require('playwright');
const start = require('./dev-server'), { newServer } = require('./fixture');

const tap = (p, name) => p.getByRole('button', { name }).first().click();
const see = (p, text) => p.getByText(text).first().waitFor({ timeout: 9000 });
const editPart = (p, part) => tap(p, 'تعديل ' + part);
const openFamily = (p, name) => p.locator('.row', { hasText: name }).click();
const title = (p) => p.locator('h1').innerText();
const cells = (app, code) => app.book.getSheetByName('إدخال').cells[code - 998];

/** Starts the app and two phones, runs the steps, and fails on any script error or sideways scroll. */
async function withPhones(app, steps, query = '') {
  const site = await start(0, app), browser = await chromium.launch(), errors = [], phones = [];
  for (let i = 0; i < 2; i++) {
    const p = await browser.newPage({ viewport: { width: 375, height: 780 }, colorScheme: process.env.DARK ? 'dark' : 'light' });
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(9000);
    await p.goto(site.url + query);
    await p.locator('.row').first().waitFor();
    phones.push(p);
  }
  const shot = async (p, name) => {
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 375), 'sideways scroll: ' + name);
    if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
  };
  try {
    await steps(phones[0], phones[1], shot, site.app);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); site.close(); }
}
const phones = (name, steps) => test(name, () => withPhones(undefined, steps));

phones('add a family on one phone, see it on the other', async (a, b, shot, app) => {
  await shot(a, '01-home');
  assert.equal(await a.locator('#net').isVisible(), false); // quiet when all is well
  await tap(a, 'أسرة جديدة');
  assert.equal(await a.evaluate(() => document.activeElement.tagName), 'H1');
  await tap(a, 'التالي'); await see(a, 'اكتب اسمًا واحدًا على الأقل');
  assert.equal(await a.evaluate(() => document.activeElement.id), 'listName');
  await a.fill('#listName', 'أسرة <b>تجربة'); assert.equal(await a.locator('.err').count(), 0);
  await a.press('#listName', 'Enter'); assert.equal(await a.evaluate(() => document.activeElement.id), 'father');
  await a.fill('#phone', '+٢٠ ١٠٠ ٠٠٠-٠٠٠٠'); await a.fill('#motherId', '123'); await tap(a, 'التالي');
  assert.equal(await a.getAttribute('#motherId', 'aria-invalid'), 'true'); await shot(a, '02-step1-error');
  await a.fill('#motherId', '290 0101 0000001'); await a.fill('#fatherId', '29001010000001'); await tap(a, 'التالي'); await see(a, 'نفس رقم الأب');
  await a.fill('#fatherId', ''); await tap(a, 'التالي');
  await tap(a, 'التالي'); await see(a, 'اختر المنطقة'); await a.selectOption('#area', { label: 'منطقة المسجد' });
  await tap(a, 'التالي'); await see(a, 'اكتب عدد الأفراد'); await shot(a, '03-step2-error');
  await a.fill('#size', '٥'); await tap(a, 'أكثر عدد الأفراد'); assert.equal(await a.inputValue('#size'), '6');
  await a.fill('#income', '٢٥٠'); await tap(a, 'بالسالب'); await tap(a, 'التالي');
  await a.fill('#date', '2026-12-18'); await tap(a, 'A (0-750)');
  assert.equal(await a.locator('[aria-label="المساعدات العينية"] button').count(), 17); assert.equal(await a.locator('[aria-label="التالف"] button').count(), 6);
  await tap(a, 'سرير 120'); await tap(a, 'أكثر سرير 120');
  assert.equal(await a.locator('.step').count(), 1); await shot(a, '04-step3'); await tap(a, 'التالي'); await shot(a, '05-review');
  await a.goBack(); await see(a, 'خطوة 3 من 4'); await tap(a, 'التالي'); // the phone's Back button goes one step back
  await tap(a, 'حفظ'); await see(a, 'تم حفظ الأسرة بكود MA1007'); await shot(a, '06-family');
  await see(b, 'أسرة <b>تجربة');
  const row = cells(app, 1007);
  assert.deepEqual([row[6], row[7], row[12], row[13], row[14], row[21], row[45]], ['أسرة <b>تجربة', -250, 29001010000001, 1000000000, 6, 2, true]);
  await a.goBack(); await a.waitForTimeout(100); assert.equal(await a.locator('#foot').count(), 0); // the saved form does not come back
});

phones('review says when the phone is missing', async (a, b, shot) => {
  await tap(a, 'أسرة جديدة'); await a.fill('#listName', 'أسرة'); await tap(a, 'التالي');
  await a.selectOption('#area', { index: 1 }); await a.fill('#size', '3'); await tap(a, 'التالي'); await tap(a, 'التالي');
  await see(a, 'غير مكتوب'); await shot(a, '07-review-no-phone');
});

phones('home: search in any order, not-assessed filter, and the list keeps its place', async (a, b, shot, app) => {
  const count = () => a.locator('.row').count();
  await a.fill('#q', 'سَلمي  أم'); assert.equal(await count(), 1);
  await a.fill('#q', 'لا أحد'); assert.equal(await count(), 0); await a.fill('#q', '');
  await tap(a, 'لم تُقيّم (1)'); assert.equal(await count(), 1); await shot(a, '08-filter'); await tap(a, 'لم تُقيّم (1)'); assert.equal(await count(), 6);
  await a.setViewportSize({ width: 375, height: 400 });
  await a.evaluate(() => scrollTo(0, 250)); await openFamily(a, 'أم كريم'); await see(a, 'كود MA1001');
  await tap(a, 'رجوع'); assert.ok(await a.evaluate(() => scrollY) >= 200);
  await openFamily(a, 'أم كريم'); await see(a, 'كود MA1001'); await a.goBack(); await a.locator('.row').first().waitFor();
  assert.ok(await a.evaluate(() => scrollY) >= 200);
  cells(app, 1002)[0] = ''; await b.reload(); await see(b, 'كودها غير صحيح: 1'); await shot(b, '09-no-code');
});

test('a personal link still works after moving around and reloading', async () => {
  const app = newServer(), key = app.box.addUser_('شخص 1');
  app.state.email = '';
  await withPhones(app, async (a) => {
    await openFamily(a, 'أم سلمى'); await see(a, 'كود MA1002');
    assert.equal(new URL(a.url()).searchParams.get('k'), key);
    await a.reload(); await a.locator('.row').first().waitFor();
  }, '?k=' + key);
});

phones('leaving a changed form asks first', async (a, b, shot) => {
  await tap(a, 'أسرة جديدة'); await tap(a, 'رجوع'); await a.locator('.row').first().waitFor(); // nothing typed: no question
  await tap(a, 'أسرة جديدة'); await a.fill('#listName', 'أسرة'); await tap(a, 'رجوع'); await see(a, 'تخرج من غير حفظ؟'); await shot(a, '10-leave');
  await tap(a, 'أكمل الكتابة'); assert.equal(await a.inputValue('#listName'), 'أسرة');
  await a.goBack(); await see(a, 'تخرج من غير حفظ؟'); await tap(a, 'أكمل الكتابة'); assert.equal(await a.inputValue('#listName'), 'أسرة');
  let asked = 0;
  a.on('dialog', (d) => { asked++; d.dismiss(); });
  await a.reload({ timeout: 1500 }).catch(() => {}); assert.equal(asked, 1);
  await a.goBack(); await tap(a, 'اخرج من غير حفظ'); await a.locator('.row').first().waitFor();
});

phones('bride, services, project and notes', async (a, b, shot, app) => {
  await openFamily(a, 'أسرة أم سلمى'); await editPart(a, 'العروسة والخدمات'); await tap(a, 'نعم');
  await a.fill('#bride', 'عروسة تجربة'); await tap(a, 'لا'); assert.equal(await a.locator('#bride').count(), 0);
  await tap(a, 'نعم'); assert.equal(await a.inputValue('#bride'), 'عروسة تجربة'); // a wrong tap loses nothing
  await a.selectOption('#brideStatus', 'مخطوبة'); await a.fill('#engagement', '2026-11-01'); await a.fill('#wedding', 'بعد العيد');
  await tap(a, 'أسقف'); assert.equal(await a.locator('#projectType').count(), 0);
  await tap(a, 'مشروع'); await a.fill('#projectType', 'ماكينة خياطة'); await a.selectOption('#projectGrade', 'A');
  await shot(a, '11-extra'); await tap(a, 'حفظ'); await see(a, 'تم حفظ التعديل');
  await editPart(a, 'التقييم والاحتياجات'); await a.fill('#notes', 'ملاحظة خاصة'); await tap(a, 'حفظ'); await see(a, 'ملاحظة خاصة'); await shot(a, '12-family-extra');
  const row = cells(app, 1002);
  assert.deepEqual([row[15], row[18], row[20], row[51], row[54], row[60], row[61], row[62]],
    ['عروسة تجربة', 'مخطوبة', 'بعد العيد', 'ملاحظة خاصة', true, true, 'ماكينة خياطة', 'A']);
  assert.ok(!(await b.locator('body').innerText()).includes('ملاحظة خاصة'));
});

phones('bride "no" saves no bride', async (a, b, shot, app) => {
  await openFamily(a, 'أسرة أم سلمى'); await editPart(a, 'العروسة والخدمات'); await tap(a, 'نعم'); await a.fill('#bride', 'عروسة'); await tap(a, 'لا');
  await tap(a, 'أسقف'); await tap(a, 'حفظ'); await see(a, 'تم حفظ التعديل');
  assert.equal(cells(app, 1002)[15], '');
});

phones('odd old values are shown, and an unrelated edit leaves them alone', async (a, b, shot, app) => {
  const row = () => JSON.stringify(cells(app, 1005)), before = row();
  await openFamily(a, 'أم نور'); await see(a, 'بطانية (واحدة)'); await shot(a, '13-odd');
  for (const part of ['بيانات الأسرة', 'السكن وعدد الأفراد', 'التقييم والاحتياجات', 'العروسة والخدمات']) {
    await editPart(a, part); await shot(a, '14-odd-' + part); await tap(a, 'حفظ'); await a.locator('dl').first().waitFor();
  }
  assert.equal(row(), before);
  await editPart(a, 'السكن وعدد الأفراد'); await a.fill('#village', 'قرية أخرى'); await tap(a, 'حفظ'); await see(a, 'تم حفظ التعديل');
  assert.equal(row(), before.replace('قرية تجريبية', 'قرية أخرى'));
  await editPart(a, 'التقييم والاحتياجات'); await tap(a, 'اكتب عددًا بدلًا منه'); await tap(a, 'حفظ'); await see(a, 'تم حفظ التعديل');
  assert.equal(cells(app, 1005)[23], 1);
});

phones('assessing an old family fills in an empty date and type, visibly', async (a, b, shot, app) => {
  await openFamily(a, 'أم آدم'); await tap(a, 'تقييم الأسرة'); await see(a, 'فملأناه لك');
  assert.match(await a.inputValue('#date'), /^20\d\d-\d\d-\d\d$/); await shot(a, '15-assess');
  await tap(a, 'B (750-1500)'); await tap(a, 'حفظ'); await see(a, 'تم حفظ التعديل');
  assert.deepEqual([cells(app, 1006)[44], cells(app, 1006)[46]], ['عام', true]);
});

phones('possible and certain duplicates', async (a, b, shot, app) => {
  cells(app, 1003)[10] = 29001010000001; await a.reload(); await a.locator('.row').first().waitFor();
  await tap(a, 'أسرة جديدة'); await a.fill('#mother', 'ربه  المنزل'); await see(a, 'قد تكون مسجلة من قبل'); await shot(a, '16-alike');
  await tap(a, 'MA1001'); await see(a, 'تخرج من غير حفظ؟'); await tap(a, 'أكمل الكتابة');
  await a.fill('#mother', 'اسم جديد'); assert.equal(await a.locator('#alike button').count(), 0);
  await a.fill('#motherId', '29001010000001'); await tap(a, 'التالي'); await a.selectOption('#area', { index: 1 }); await a.fill('#size', '3');
  await tap(a, 'التالي'); await tap(a, 'التالي'); await tap(a, 'حفظ'); await see(a, 'مسجل من قبل'); await shot(a, '17-duplicate');
  assert.equal(await a.getByRole('button', { name: 'حفظ', exact: true }).count(), 0);
  await tap(a, 'افتح الأسرة MA1003'); await tap(a, 'أكمل الكتابة'); await tap(a, 'حفظ رغم التكرار'); await see(a, 'بكود MA1007');
});

phones('both change the same field: the second person chooses', async (a, b, shot) => {
  for (const p of [a, b]) { await openFamily(p, 'أسرة أم سلمى'); await editPart(p, 'بيانات الأسرة'); }
  await a.fill('#father', 'اسم أول'); await b.fill('#father', 'اسم ثان');
  await tap(a, 'حفظ'); await see(a, 'تم حفظ التعديل');
  await tap(b, 'حفظ'); await see(b, 'احتفظ بتعديلي'); await shot(b, '18-conflict');
  await tap(b, 'احتفظ بتعديلي'); await see(b, 'تم حفظ التعديل'); await see(a, 'اسم ثان');
});

phones('rows moved in the sheet: the edit is refused and the page reloads', async (a, b, shot, app) => {
  await openFamily(a, 'أم كريم'); await editPart(a, 'السكن وعدد الأفراد'); await a.fill('#village', 'قرية أخرى');
  const x = cells(app, 1001), y = cells(app, 1003);
  for (let c = 2; c < 63; c++) [x[c], y[c]] = [y[c], x[c]];
  await tap(a, 'حفظ'); await see(a, 'تغيّرت صفوف الشيت'); await shot(a, '19-moved');
  assert.ok(![...x, ...y].includes('قرية أخرى'));
  await tap(a, 'افتح القائمة'); await openFamily(a, 'أم كريم'); await see(a, 'كود MA1003');
});

phones('the connection drops during a save: it is sent later, once', async (a, b, shot, app) => {
  let lost = 0;
  await tap(a, 'أسرة جديدة'); await a.fill('#listName', 'أسرة بلا شبكة'); await tap(a, 'التالي'); await a.selectOption('#area', { index: 1 });
  await a.fill('#size', '4'); await tap(a, 'التالي'); await tap(a, 'التالي');
  // The first try reaches the server but its answer is lost. The second never leaves the phone.
  await a.route('**/call', async (r) => {
    if (lost >= 2 || !r.request().postData().includes('apiApply')) return r.continue();
    if (!lost++) await r.fetch();
    await r.abort();
  });
  await tap(a, 'حفظ'); await see(a, 'لا يوجد اتصال'); await shot(a, '20-offline');
  await a.locator('#saving').getByText('لا تغلق الصفحة').waitFor();
  await a.goBack(); assert.equal(await title(a), 'العروسة والخدمات'); // stays until there is an answer
  await see(a, 'تم حفظ الأسرة بكود MA1007'); await see(b, 'أسرة بلا شبكة');
  assert.equal(app.book.getSheetByName('إدخال').cells.filter((r) => r && r[6] === 'أسرة بلا شبكة').length, 1);
});

test('the pasted version (dist/) works in the browser too', () => withPhones(newServer({ root: require('../tools/bundle')() }), async (a, b) => {
  await openFamily(a, 'أسرة أم آدم'); await tap(a, 'تقييم الأسرة'); await tap(a, 'الدخل عالي جدًا'); await tap(a, 'حفظ'); await see(a, 'تم حفظ');
  await b.locator('.row', { hasText: 'أم آدم' }).getByText('الدخل عالي جدًا').waitFor();
}));

phones('a quick second tap on minus never changes another item', async (a, b, shot, app) => {
  await openFamily(a, 'أسرة أم سلمى'); await editPart(a, 'التقييم والاحتياجات');
  await tap(a, 'سرير 120'); await tap(a, 'مرتبة 120');
  await a.getByRole('button', { name: 'أقل سرير 120' }).dblclick();
  assert.deepEqual(await a.evaluate(() => FORM.v.items.slice(0, 2)), [1, 1]);
  await tap(a, 'سرير 120'); await tap(a, 'حفظ'); await see(a, 'تم حفظ التعديل');
  assert.deepEqual(cells(app, 1002).slice(21, 23).map(Number), [0, 1]);
});

phones('a refusal about chips is still shown', async (a) => {
  await openFamily(a, 'أسرة أم سلمى'); await editPart(a, 'التقييم والاحتياجات');
  await a.evaluate(() => showFormError({ key: 'items', text: 'رسالة تجربة' })); await see(a, 'رسالة تجربة');
});

phones('the page is closed during a save without internet: opening it again finishes the save, once', async (a, b, shot, app) => {
  const count = () => app.book.getSheetByName('إدخال').cells.filter((r) => r && r[6] === 'أسرة أغلقت').length;
  await tap(a, 'أسرة جديدة'); await a.fill('#listName', 'أسرة أغلقت'); await tap(a, 'التالي'); await a.selectOption('#area', { index: 1 });
  await a.fill('#size', '4'); await tap(a, 'التالي'); await tap(a, 'التالي');
  await a.route('**/call', (r) => (r.request().postData().includes('apiApply') ? r.abort() : r.continue()));
  await tap(a, 'حفظ'); await a.locator('#saving').getByText('لا تغلق الصفحة').waitFor(); await shot(a, '21-offline-save');
  a.on('dialog', (d) => d.accept());
  await a.unroute('**/call'); assert.equal(count(), 0);
  await a.reload(); await see(a, 'تم حفظ الأسرة بكود MA1007'); assert.equal(count(), 1);
  assert.equal(await a.evaluate(() => Object.keys(localStorage).length), 0); // nothing stays on the phone
  await a.reload(); await a.locator('.row').first().waitFor(); assert.equal(count(), 1);
});

phones('a save finished after reopening can still be questioned', async (a, b, shot, app) => {
  await openFamily(a, 'أسرة أم كريم'); await editPart(a, 'السكن وعدد الأفراد'); await a.fill('#size', '9');
  await a.route('**/call', (r) => (r.request().postData().includes('apiApply') ? r.abort() : r.continue()));
  await tap(a, 'حفظ'); await a.locator('#saving').getByText('لا تغلق الصفحة').waitFor();
  await openFamily(b, 'أسرة أم كريم'); await editPart(b, 'السكن وعدد الأفراد'); await b.fill('#size', '7'); await tap(b, 'حفظ'); await see(b, 'تم حفظ التعديل');
  a.on('dialog', (d) => d.accept()); await a.unroute('**/call'); await a.reload();
  await tap(a, 'احتفظ بتعديلي'); await see(a, 'تم حفظ التعديل'); assert.equal(cells(app, 1001)[14], 9);
});

phones('the review shows what is chosen in the last step, and a high income gets a hint', async (a, b, shot) => {
  await tap(a, 'أسرة جديدة'); await a.fill('#listName', 'أسرة مراجعة'); await tap(a, 'التالي'); await a.selectOption('#area', { index: 1 });
  await a.fill('#size', '4'); await a.fill('#income', '99999'); await tap(a, 'التالي');
  assert.equal(await a.getByText('أعلى من حدود').count(), 0);
  await tap(a, 'A (0-750)'); await see(a, 'أعلى من حدود التقييم A'); await shot(a, '22-income'); await tap(a, 'التالي');
  await tap(a, 'نعم'); await a.fill('#bride', 'عروسة مراجعة'); await tap(a, 'أسقف');
  await a.locator('#review').getByText('عروسة مراجعة').waitFor(); await a.locator('#review').getByText('أسقف').waitFor(); await shot(a, '23-review');
  await tap(a, 'حفظ'); await see(a, 'تم حفظ الأسرة');
});

test('what a phone kept is cleared: too old, broken, or the link was stopped', async () => {
  const app = newServer(), key = app.box.addUser_('شخص 1');
  await withPhones(app, async (a) => {
    const kept = () => a.evaluate(() => Object.keys(localStorage));
    await a.evaluate(() => {
      const put = (k, at, form) => localStorage.setItem(k, JSON.stringify({ opId: k, op: {}, form, at }));
      put('maadi-unsent-other-1', Date.now() - 8 * 864e5, {}); put('maadi-unsent-other-2', Date.now(), {}); put(BOOT.slot + 'x', Date.now(), { v: 1 });
      localStorage.setItem(BOOT.slot + 'y', '{');
    });
    await a.evaluate(() => localStorage.setItem(BOOT.slot + 'x', JSON.stringify({ opId: 'x', op: {}, form: { step: 99 }, at: Date.now() })));
    await a.reload(); await see(a, 'لم نستطع إكمال'); await a.locator('.row').first().waitFor();
    assert.deepEqual(await kept(), ['maadi-unsent-other-2']);
    await a.evaluate(() => localStorage.setItem(BOOT.slot + 'z', 'x'));
    app.box.stopUser_('شخص 1'); app.state.email = '';
    await a.reload(); await see(a, 'هذا الرابط لا يعمل');
    assert.deepEqual(await kept(), ['maadi-unsent-other-2']);
  }, '?k=' + key);
});
