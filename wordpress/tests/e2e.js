// Checks the directory end to end in a browser.
// Needs a test WordPress with the plugin, a test database and mail written to MAIL_LOG (one JSON object per line).
// BASE=http://localhost:8088 PAGE=/green-pages-preview/ node e2e.js   (PART=layout checks the page widths instead)
// The flow part needs both tabs switched on in Green Pages > Settings.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8088';
const PAGE = BASE + (process.env.PAGE || '/green-pages-preview/');
const MAIL = process.env.MAIL_LOG || '/tmp/mail.log';
const SHOTS = process.env.SHOTS;
let bad = 0;
const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' -> ' + JSON.stringify(x))); if (!c) { bad++; } };

(async () => {
	const b = await chromium.launch();
	const errors = [];
	const open = async (w, h, url) => {
		const c = await b.newContext({ viewport: { width: w, height: h } });
		const p = await c.newPage(); p.setDefaultTimeout(8000);
		await p.route((u) => u.origin !== new URL(BASE).origin && !/^fonts\./.test(u.hostname), (r) => r.fulfill({ status: 204 }));
		await p.route(/nominatim/, (r) => r.fulfill({ json: [{ boundingbox: ['-1.4', '-1.1', '36.6', '37.1'] }] }));
		p.on('console', (m) => { if (m.type() === 'error' && !/status of 4(09|22|03|04)/.test(m.text())) { errors.push(m.text()); } });
		p.on('pageerror', (e) => errors.push(e.message));
		await p.goto(url || PAGE);
		return p;
	};
	const count = async (p) => parseInt(await p.textContent('#gp-count'), 10);
	if (process.env.PART === 'layout') { await layout(); } else { await flow(); }
	ok(!errors.length, 'no script errors', errors.slice(0, 5));
	await b.close();
	console.log(bad ? bad + ' failed' : 'All passed');
	process.exit(bad ? 1 : 0);
	async function flow() {
	let p = await open(1440, 900);
	await p.waitForSelector('.leaflet-marker-icon');

	// Search and filters
	const total = await count(p);
	ok(total >= 105, 'all listings load', total);
	await p.fill('#gp-q', 'geothermal'); await p.waitForTimeout(300);
	ok((await p.textContent('#gp-results')).includes('KenGen'), 'search finds a category word');
	await p.fill('#gp-q', 'sao paulo'); await p.waitForTimeout(300);
	ok((await p.textContent('#gp-results')).includes('Tembici'), 'search ignores accents');
	await p.fill('#gp-q', 'life below water'); await p.waitForTimeout(300);
	ok(await count(p) >= 4, 'search finds an SDG name', await count(p));
	await p.fill('#gp-q', 'zzzz'); await p.waitForTimeout(300);
	ok(await count(p) === 0 && await p.isVisible('.gp-empty'), 'an empty result is explained');
	await p.click('#gp-clear'); ok(await count(p) === total, 'clear brings everything back');
	await p.selectOption('#gp-f-sdg', '6'); const sdg6 = await count(p); ok(sdg6 > 2 && sdg6 < 15, 'SDG filter', sdg6);
	await p.selectOption('#gp-f-region', 'Middle East');
	const cs = await p.$$eval('#gp-f-country option', (o) => o.map((x) => x.textContent));
	ok(cs.includes('Israel') && !cs.includes('Brazil'), 'country list follows the region', cs);
	ok(p.url().includes('gp_sdg=6'), 'filters are kept in the address');
	await p.reload(); await p.waitForTimeout(300); ok(await p.inputValue('#gp-f-region') === 'Middle East', 'a shared address opens filtered');
	await p.click('#gp-clear');
	await p.selectOption('#gp-f-category', 'g:Tourism'); ok(await count(p) === 2, 'category group filter', await count(p));
	await p.click('#gp-clear');
	for (const o of await p.$$eval('#gp-f-offering option', (x) => x.map((y) => y.value).filter(Boolean))) {
		await p.selectOption('#gp-f-offering', o); const n = await count(p); if (n < 5) { ok(false, 'at least 5 listings for ' + o, n); }
	}
	await p.selectOption('#gp-f-offering', '');
	for (const o of await p.$$eval('#gp-f-category option', (x) => x.map((y) => y.value).filter((v) => /^\d+$/.test(v)))) {
		await p.selectOption('#gp-f-category', o); if (await count(p) < 1) { ok(false, 'a listing in category ' + o); }
	}
	ok(true, 'checked every offering and category');
	await p.click('#gp-clear');

	// Map
	await p.fill('#gp-q', 'vestas'); await p.waitForTimeout(300);
	await p.click('text=Show on map'); await p.waitForSelector('.gp-pop');
	ok((await p.textContent('.gp-pop')).includes('Vestas'), 'a card opens its marker');
	await p.click('#gp-clear');
	await p.fill('#gp-place-q', 'Nairobi'); await p.click('.gp-placeform button'); await p.waitForTimeout(600);
	ok(await p.textContent('.gp-placeform .gp-status') === '', 'place search moves the map');
	ok((await p.textContent('.leaflet-control-attribution')).includes('OpenStreetMap'), 'map credit is shown');

	// Compare
	for (let i = 0; i < 3; i++) { await p.locator('.gp-card input[type=checkbox]').nth(i).check(); }
	await p.click('#gp-compare-open'); ok(await p.locator('#gp-compare thead th').count() === 3, 'three organisations compared');
	if (SHOTS) { await p.screenshot({ path: SHOTS + '/compare.png' }); }
	await p.keyboard.press('Escape'); await p.click('#gp-compare-clear');

	// Contributors
	await p.click('.gp-mute'); ok(await p.isVisible('#gp-contributors'), 'contributors open');
	const con = await p.textContent('#gp-contributors');
	ok(/Yernar Myrzabek/.test(con) && /Kevin Sequeira/.test(con) && /Built by OLGE/.test(con), 'contributors pop-up');
	if (SHOTS) { await p.screenshot({ path: SHOTS + '/contributors.png' }); }
	await p.keyboard.press('Escape');

	// Tabs by keyboard, and connections
	await p.focus('#gp-tab-directory'); await p.keyboard.press('ArrowRight');
	ok(await p.isVisible('.gp-net') && await p.locator('.gp-net path').count() > 50, 'connections drawn');
	await p.click('.gp-node:has-text("Tourism")'); if (SHOTS) { await p.screenshot({ path: SHOTS + '/connections.png', fullPage: true }); }
	await p.click('text=See them in the directory'); ok(await count(p) === 2, 'connections open the directory');
	await p.click('#gp-tab-cases'); ok(await p.isVisible('text=No case studies yet'), 'empty case studies explained');

	// Submit: checks, honeypot-free path, email, duplicate
	await p.goto(PAGE); await p.click('.gp-searchrow [data-gp-open=gp-submit]');
	await p.click('#gp-submit-form button[type=submit]');
	ok(await p.locator('#gp-submit-form .gp-err').count() >= 7, 'missing fields are marked', await p.locator('#gp-submit-form .gp-err').count());
	if (SHOTS) { await p.screenshot({ path: SHOTS + '/submit-errors.png' }); }
	const id = Date.now();
	const f = '#gp-submit-form ';
	await p.fill(f + '[name=name]', 'Test Org ' + id + ' <b>x</b>'); await p.fill(f + '[name=email]', 'owner@test' + id + '.org');
	await p.selectOption(f + '[name=country]', 'Austria'); await p.fill(f + '[name=city]', 'Vienna');
	await p.selectOption(f + '[name=org_type]', 'NGO'); await p.selectOption(f + '[name=offering_type]', 'Training'); await p.selectOption(f + '[name=category]', '9');
	await p.fill(f + '[name=website]', 'www.test' + id + '.org'); await p.fill(f + '[name=description]', 'A test <script>alert(1)</script> organisation that trains people to install and look after solar panels on homes.');
	await p.click(f + 'summary'); await p.check(f + '[name="sdgs[]"][value="7"]'); await p.check(f + '[name="seeking[]"][value="Partners"]');
	await p.locator(f + '[name="case_title[]"]').first().fill('Our solar report'); await p.locator(f + '[name="case_url[]"]').first().fill('example.org/report.pdf');
	await p.fill(f + '[name=linkedin]', 'linkedin.com/company/test');
	await p.setInputFiles(f + '[name=logo]', { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('not an image') });
	await p.check(f + '[name=consent]'); await p.click(f + 'button[type=submit]'); await p.waitForSelector('#gp-err-logo');
	ok(true, 'a fake image is refused');
	await p.setInputFiles(f + '[name=logo]', { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64') });
	await p.click(f + 'button[type=submit]'); await p.waitForSelector('.gp-thanks');
	ok(true, 'a listing can be submitted');
	ok(await p.locator('#gp-submit-h').isHidden() && !/needs no account/.test(await p.locator('#gp-submit').innerText()), 'the thank-you message stands alone');
	ok(await p.getByRole('dialog', { name: 'Thank you' }).count() === 1, 'the thank-you pop-up is named');
	if (SHOTS) { await p.screenshot({ path: SHOTS + '/submit-thanks.png' }); }
	await p.click('.gp-thanks [data-gp-close]'); await p.click('.gp-searchrow [data-gp-open=gp-submit]');
	ok(await p.locator('#gp-submit-h').isVisible() && await p.locator('#gp-submit-form').isVisible() && !await p.locator('.gp-thanks').count(), 'the form is back when reopened');
	await p.click('#gp-submit .gp-x');
	const mails = () => fs.readFileSync(MAIL, 'utf8').trim().split('\n').map((x) => JSON.parse(x));
	const key = mails().map((m) => (m.message.match(/listing-edit\/\?key=[0-9a-f]+/) || [])[0]).filter(Boolean).pop();
	ok(!!key, 'the owner is emailed a link');
	const dup = await p.evaluate(async (w) => { const x = new FormData(document.querySelector('#gp-submit-form')); for (const [k, v] of Object.entries({ name: 'Again', email: 'a@b.org', country: 'Austria', org_type: 'NGO', offering_type: 'Service', category: '9', website: 'https://' + w, description: 'x', consent: '1' })) { x.set(k, v); } return (await fetch(JSON.parse(document.querySelector('#gp-config').textContent).api + 'submit', { method: 'POST', body: x })).status; }, 'test' + id + '.org/other');
	ok(dup === 409, 'the same website cannot be listed twice', dup);

	// Admin approves
	const a = await open(1300, 900, BASE + '/wp-login.php');
	await a.fill('#user_login', 'admin'); await a.fill('#user_pass', process.env.ADMIN_PASS || 'admin'); await a.click('#wp-submit'); await a.waitForLoadState();
	await a.goto(BASE + '/wp-admin/admin.php?page=olge-green-pages');
	ok((await a.textContent('table')).includes('Test Org ' + id), 'the submission waits for review');
	if (SHOTS) { await a.screenshot({ path: SHOTS + '/admin.png' }); }
	await a.locator('tr', { hasText: 'Test Org ' + id }).locator('input[type=checkbox]').check(); await a.selectOption('[name=bulk]', 'approved'); await a.click('text=Apply'); await a.waitForLoadState();
	ok((await a.textContent('.notice')).includes('1 listing'), 'admin approves it');
	for (const s of ['olge-gp-analytics', 'olge-gp-categories', 'olge-gp-opportunities', 'olge-gp-settings', 'olge-green-pages&edit=0']) {
		const r = await a.goto(BASE + '/wp-admin/admin.php?page=' + s); ok(r.status() === 200 && !/Fatal error|Warning:/.test(await a.content()), 'admin screen ' + s);
		if (SHOTS) { await a.screenshot({ path: SHOTS + '/admin-' + s.replace(/\W/g, '') + '.png' }); }
	}

	// The owner edits through the link
	const slug = 'test-org-' + id + '-x';
	await p.goto(BASE + '/' + key); await p.selectOption('#gp-edit [name=country]', 'Kenya'); await p.fill('#gp-edit [name=description]', 'Changed by the owner. ' + 'We train solar installers across the region and support them for a year afterwards.');
	await p.click('#gp-edit button[type=submit]'); await p.waitForSelector('text=Your changes are saved'); ok(true, 'the owner can edit');
	await p.goto(BASE + '/listing/' + slug + '/');
	const lp = await p.textContent('.gp-single');
	ok(/Changed by the owner/.test(lp) && /Kenya/.test(lp) && /Africa/.test(lp), 'the edit shows on the listing page');
	ok(/Email verified/.test(lp) && /Website verified/.test(lp) && /Profile complete/.test(lp), 'badges are earned', lp.slice(0, 200));
	ok(/Our solar report/.test(lp) && /Partners/.test(lp) && await p.locator('.gp-related .gp-card').count() === 3, 'case study, looking for and related listings show');
	ok(await p.locator('script[type="application/ld+json"]').count() >= 1 && (await p.getAttribute('meta[name=robots]', 'content')).includes('noindex'), 'search data is present and the preview is hidden from search');
	if (SHOTS) { await p.screenshot({ path: SHOTS + '/listing.png', fullPage: true }); }
	await p.fill('#gp-el', 'wrong@example.org'); const before = mails().length; await p.click('#gp-editlink button'); await p.waitForSelector('#gp-editlink .gp-status:has-text("on its way")');
	ok(mails().length === before, 'a wrong email gets the same answer and no link');
	await p.goto(BASE + '/listing-edit/?key=bad'); ok(await p.isVisible('text=This edit link no longer works'), 'a bad link is refused');

	// Opportunity
	await p.goto(PAGE + '#opportunities'); await p.click('text=Post an opportunity');
	const g = '#gp-opp-form ';
	await p.fill(g + '[name=title]', 'Test grant ' + id); await p.selectOption(g + '[name=kind]', 'Grant'); await p.fill(g + '[name=url]', 'example.org/grant'); await p.fill(g + '[name=email]', 'x@example.org'); await p.fill(g + '[name=deadline]', '2020-01-01');
	await p.click(g + 'button[type=submit]'); await p.waitForSelector('#gp-err-deadline'); await p.fill(g + '[name=deadline]', '2099-01-01');
	await p.click(g + 'button[type=submit]'); await p.waitForSelector('#gp-opp .gp-thanks');
	await a.goto(BASE + '/wp-admin/admin.php?page=olge-gp-opportunities'); await a.locator('tr', { hasText: 'Test grant ' + id }).locator('text=Approve').click(); await a.waitForLoadState();
	await p.goto(PAGE + '#opportunities'); await p.reload(); ok((await p.textContent('#gp-opportunities')).includes('Test grant ' + id), 'an approved opportunity shows');

	// Clean up through the admin
	await a.locator('tr', { hasText: 'Test grant ' + id }).locator('text=Delete').click(); await a.waitForLoadState();
	await a.goto(BASE + '/wp-admin/admin.php?page=olge-green-pages&status=approved&s=' + id); a.on('dialog', (d) => d.accept());
	await a.locator('tbody input[type=checkbox]').first().check(); await a.selectOption('[name=bulk]', 'delete'); await a.click('text=Apply'); await a.waitForLoadState();
	const gone = await p.goto(BASE + '/listing/' + slug + '/'); ok(gone.status() === 404, 'a deleted listing is gone');
	}
	async function layout() {
		for (const [n, u] of [['directory', PAGE], ['connections', PAGE + '#connections'], ['listing', BASE + '/listing/vestas/']]) {
			await Promise.all([[320, 640], [390, 844], [820, 1180], [1024, 768], [1440, 900], [1920, 1080]].map(async ([w, h]) => {
				const s = await open(w, h, u); await s.waitForTimeout(400);
				const over = await s.evaluate(() => { const r = document.querySelector('.gp'); return [...r.querySelectorAll('*')].filter((e) => e.offsetParent && !e.closest('.gp-tabs,.leaflet-container,dialog') && e.getBoundingClientRect().right > innerWidth + 1).slice(0, 3).map((e) => e.className || e.tagName); });
				ok(!over.length, n + ' fits at ' + w, over);
				if (SHOTS) { await s.screenshot({ path: `${SHOTS}/${n}-${w}.png`, fullPage: n !== 'directory' || w > 921 }); }
				await s.context().close();
			}));
		}
	}
})().catch((e) => { console.error(e); process.exit(1); });
