/** Two people using the app at the same time, in a real browser. Needs Playwright. */
const test = require('node:test'), assert = require('node:assert');
const { chromium } = require('playwright');
const start = require('./dev-server');

test('two phones, one sheet', async () => {
  const site = await start(0), browser = await chromium.launch(), errors = [];
  const open = async () => {
    const p = await browser.newPage({ viewport: { width: 375, height: 780 } });
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(site.url);
    await p.getByText('ماذا تريد أن تعمل؟').waitFor();
    return p;
  };
  const tap = (p, name) => p.getByRole('button', { name }).first().click();
  const see = (p, text) => p.getByText(text).first().waitFor({ timeout: 9000 });
  const shot = (p, n) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${n}.png` });
  try {
    const a = await open(), b = await open();
    await shot(a, 1);

    // Add a family on phone A; phone B sees it without refreshing.
    await tap(a, 'أسرة جديدة'); await tap(a, 'التالي'); await see(a, 'اكتب اسمًا واحدًا على الأقل');
    await a.fill('#listName', 'أسرة <b>تجربة'); await a.fill('#phone', '٠١٠٠٠٠٠٠٠٠٠'); await shot(a, 2); await tap(a, 'التالي');
    await a.selectOption('#area', 'منطقة المسجد'); await tap(a, 'أكثر'); await tap(a, 'أكثر'); await shot(a, 3); await tap(a, 'التالي');
    await tap(a, 'A (0-750)'); await tap(a, 'إضافة صنف'); await tap(a, 'أكثر سرير 120'); await shot(a, 4); await tap(a, 'التالي'); await shot(a, 5);
    await tap(a, 'حفظ'); await see(a, 'تم حفظ الأسرة بكود MA1007'); await shot(a, 6);
    await see(b, 'أسرة <b>تجربة');

    // Bags: both mark different families; an open form is never disturbed.
    await tap(a, 'رجوع'); await tap(a, 'توزيع الشنط'); await tap(b, 'توزيع الشنط');
    await tap(a, 'تسليم أسرة أم كريم'); await tap(b, 'تسليم أسرة عم حسن');
    await a.getByRole('button', { name: 'استلمت أسرة عم حسن' }).waitFor({ timeout: 9000 });
    await b.getByRole('button', { name: 'استلمت أسرة أم كريم' }).waitFor({ timeout: 9000 });
    await shot(a, 7);

    // Connection drops during a save: it is kept and sent later, once.
    let down = true;
    await a.route('**/call', (r) => (down ? r.abort() : r.continue()));
    await tap(a, 'تسليم أسرة أم ياسين'); await see(a, 'لا يوجد اتصال'); down = false;
    await a.waitForFunction(() => DB.pending.length === 0 && document.getElementById('net').textContent === 'محفوظ', null, { timeout: 15000 });
    await b.getByRole('button', { name: 'استلمت أسرة أم ياسين' }).waitFor({ timeout: 9000 });

    // Same field edited by both: the second person chooses.
    for (const p of [a, b]) { await tap(p, 'رجوع'); await p.getByRole('button', { name: /أسرة أم سلمى/ }).click(); await tap(p, 'تعديل البيانات'); }
    await a.fill('#father', 'اسم أول'); await b.fill('#father', 'اسم ثان');
    for (const p of [a, b]) { for (let i = 0; i < 3; i++) await tap(p, 'التالي'); await tap(p, 'حفظ'); if (p === a) await see(a, 'تم حفظ التعديل'); }
    await see(b, 'احتفظ بتعديلي'); await shot(b, 8); await tap(b, 'احتفظ بتعديلي'); await see(b, 'تم حفظ التعديل');
    await see(a, 'اسم ثان');

    // Visit, order, delivery.
    await tap(a, 'تسجيل الزيارة'); await shot(a, 9); await tap(a, 'تمت الزيارة'); await see(a, 'جاهزة للطلبية');
    await tap(a, 'رجوع'); await tap(a, 'طلبية القافلة'); await tap(a, 'إضافة أسرة أم سلمى'); await shot(a, 10);
    await tap(a, 'تم تسليم الطلبية'); await tap(a, 'تأكيد التسليم'); await see(a, 'تم تسجيل تسليم الطلبية');
    await see(b, 'استلمت الأجهزة');
    await a.fill('#q', 'سلمي'); await a.fill('#q', 'سلمى'); assert.equal(await a.locator('#found .row').count(), 1);
    assert.equal(await a.evaluate(() => document.documentElement.scrollWidth), 375);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); site.close(); }
});
