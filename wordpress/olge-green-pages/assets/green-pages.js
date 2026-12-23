/* OLGE Green Pages. No build step, no dependencies beyond Leaflet for the maps. */
(function () {
	'use strict';
	const $ = (s, r) => (r || document).querySelector(s);
	const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
	const node = $('#gp-config');
	if (!node) { return; }
	const C = JSON.parse(node.textContent);

	/** Builds an element. Text is always set as text, so listing content can never become markup. */
	function el(tag, attrs, ...kids) {
		const e = document.createElement(tag);
		for (const [k, v] of Object.entries(attrs || {})) {
			if (v === null || v === undefined || v === false) { continue; }
			if (k.startsWith('on')) { e.addEventListener(k.slice(2), v); } else { e.setAttribute(k, v === true ? '' : v); }
		}
		e.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== ''));
		return e;
	}
	const web = (u) => (/^https?:\/\//i.test(u || '') ? u : null);
	const clip = (t, n) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t);
	const fold = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

	// Pop-ups ------------------------------------------------------------------
	document.addEventListener('click', (e) => {
		const open = e.target.closest('[data-gp-open]');
		if (open) { const d = document.getElementById(open.dataset.gpOpen); if (d) { d.showModal(); } }
		if (e.target.closest('[data-gp-close]')) { e.target.closest('dialog').close(); }
		if (e.target.matches && e.target.matches('dialog.gp-dialog') && !$('form', e.target)) { e.target.close(); }
	});

	// Forms ----------------------------------------------------------------------
	function showErrors(form, errors) {
		$$('.gp-err', form).forEach((x) => x.remove());
		$$('[aria-invalid]', form).forEach((x) => { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); });
		let first = null;
		for (const [k, msg] of Object.entries(errors)) {
			const box = $('[data-field="' + k + '"]', form);
			if (!box) { continue; }
			const input = $('input,select,textarea', box);
			const id = 'gp-err-' + k;
			box.append(el('p', { class: 'gp-err', id }, msg));
			if (input) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', id); }
			const det = box.closest('details');
			if (det) { det.open = true; }
			first = first || input;
		}
		if (first) { first.focus(); }
	}
	async function send(path, body) {
		const r = await fetch(C.api + path, { method: 'POST', body });
		let j = {};
		try { j = await r.json(); } catch (e) { /* handled below */ }
		return { code: r.status, ...j };
	}
	function wire(form, path, done) {
		if (!form) { return; }
		form.addEventListener('submit', async (e) => {
			e.preventDefault();
			const status = $('.gp-status', form), btn = $('button[type=submit]', form);
			const errs = {};
			$$('input,select,textarea', form).forEach((f) => {
				const box = f.closest('[data-field]');
				if (!box || f.checkValidity()) { return; }
				errs[box.dataset.field] = f.type === 'checkbox' ? 'Tick the box to continue.' : f.validity.valueMissing ? 'Fill in this field.' : f.type === 'email' ? 'Enter a valid email address.' : f.validationMessage;
			});
			showErrors(form, errs);
			if (Object.keys(errs).length) { status.textContent = 'Check the marked fields.'; return; }
			btn.disabled = true; status.textContent = 'Sending…';
			try {
				const r = await send(path, new FormData(form));
				status.textContent = '';
				if (r.errors) { showErrors(form, r.errors); status.textContent = 'Check the marked fields.'; }
				else if (r.duplicate) {
					status.replaceChildren('This organisation is already listed. ', r.url ? el('a', { href: r.url }, 'View the listing') : 'It is waiting for review.');
				} else if (r.ok) { done(r, form, status); }
				else { status.textContent = r.message || 'Something went wrong. Please try again.'; }
			} catch (x) { status.textContent = 'You seem to be offline. Check your connection and try again.'; }
			btn.disabled = false;
		});
	}
	const thanks = (title, text) => (r, form) => {
		// The pop-up shows only this message, so its own heading and intro step aside until it closes.
		const dlg = form.closest('dialog'), rest = [...dlg.children].filter((x) => !x.matches('.gp-x')), label = dlg.getAttribute('aria-labelledby'), id = dlg.id + '-thanks';
		const box = el('div', { class: 'gp-thanks', tabindex: '-1' }, el('h2', { id }, title), el('p', {}, typeof text === 'function' ? text(r) : text), el('button', { type: 'button', class: 'gp-btn', 'data-gp-close': true }, 'Close'));
		form.reset(); rest.forEach((x) => { x.hidden = true; });
		dlg.append(box); dlg.setAttribute('aria-labelledby', id); box.focus();
		dlg.addEventListener('close', () => { box.remove(); rest.forEach((x) => { x.hidden = false; }); dlg.setAttribute('aria-labelledby', label); }, { once: true });
	};
	wire($('#gp-submit-form'), 'submit', thanks('Thank you', (r) => 'Your listing is waiting for review.' + (r.mailed ? ' We sent you an email with a link to confirm your address and edit the listing.' : '')));
	wire($('#gp-opp-form'), 'opportunity', thanks('Thank you', 'Your post is waiting for review.'));
	wire($('#gp-editlink'), 'edit-link', (r, f, s) => { s.textContent = r.message; });
	wire($('#gp-edit'), 'edit', (r, f, s) => { s.replaceChildren('Your changes are saved. ', r.url ? el('a', { href: r.url }, 'View your listing') : ''); });

	// Maps -----------------------------------------------------------------------
	function baseMap(id, opts) {
		const m = L.map(id, Object.assign({ scrollWheelZoom: false, worldCopyJump: true, minZoom: 1 }, opts));
		L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' }).addTo(m);
		m.attributionControl.setPrefix(false);
		m.on('focus click', () => m.scrollWheelZoom.enable());
		m.on('blur mouseout', () => m.scrollWheelZoom.disable());
		return m;
	}
	const pin = (on) => L.divIcon({ className: 'gp-pin' + (on ? ' is-on' : ''), html: '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 0a12 12 0 0 0-12 12c0 9 12 20 12 20s12-11 12-20A12 12 0 0 0 12 0z"/><circle cx="12" cy="12" r="5"/></svg>', iconSize: [26, 34], iconAnchor: [13, 34], popupAnchor: [0, -32] });
	const mini = $('#gp-minimap');
	if (mini && window.L) {
		const at = [+mini.dataset.lat, +mini.dataset.lng];
		const m = baseMap(mini, { center: at, zoom: 9 });
		L.marker(at, { icon: pin(), alt: mini.dataset.name, keyboard: false }).addTo(m);
	}
	if (!C.listings) { return; }

	// Directory -------------------------------------------------------------------
	const cat = Object.fromEntries(C.categories.map((c) => [c.id, c]));
	const sdg = Object.fromEntries(C.sdgs.map((s) => [s.id, s.name]));
	const region = {};
	C.listings.forEach((l) => {
		region[l.country] = l.region;
		l.cats = l.category_ids.map((i) => cat[i]).filter(Boolean);
		l.groups = [...new Set(l.cats.map((c) => c.parent))];
		l.text = fold([l.name, l.description, l.country, l.city, l.region, l.offering_type, l.org_type, ...l.cats.flatMap((c) => [c.name, c.parent]), ...l.sdgs.flatMap((s) => ['sdg ' + s, sdg[s]]), ...l.seeking].join(' | '));
	});
	const q = $('#gp-q'), out = $('#gp-results'), count = $('#gp-count'), clear = $('#gp-clear'), split = $('#gp-split');
	const F = Object.fromEntries($$('[data-f]').map((s) => [s.dataset.f, s]));
	const picked = new Set();
	const PAGE = 24;
	let shown = [], limit = PAGE, map, cluster, markers = {}, active = null;

	const place = (l) => [...new Set([l.city, l.country].filter(Boolean))].join(', ');
	const chips = (list) => el('ul', { class: 'gp-chips' }, list.map((t) => el('li', {}, t)));
	const logo = (l) => (web(l.logo_url) ? el('img', { class: 'gp-logo', src: l.logo_url, alt: '', width: 48, height: 48, loading: 'lazy', referrerpolicy: 'no-referrer' })
		: el('span', { class: 'gp-logo', 'aria-hidden': 'true' }, (l.name.match(/[\p{L}\p{N}]/u) || ['•'])[0].toUpperCase()));
	function badges(l) {
		const b = [['featured', 'Featured', 'Chosen by OLGE to appear first'], ['email_verified', 'Email verified', 'The owner confirmed this email address'], ['website_verified', 'Website verified', "The owner's confirmed email is at this website's address"], ['profile_complete', 'Profile complete', 'All the main details are filled in']].filter((x) => l[x[0]]);
		return b.length ? el('div', { class: 'gp-badges' }, b.map((x) => el('span', { class: 'gp-badge gp-badge-' + x[0].replace('_', '-'), title: x[2] }, x[1]))) : null;
	}
	const link = (l) => C.listingBase + l.slug + '/';

	function card(l) {
		const box = el('input', { type: 'checkbox', onchange: () => pick(l.id, box.checked) });
		box.checked = picked.has(l.id);
		return el('article', { class: 'gp-card' + (active === l.id ? ' is-on' : ''), 'data-id': l.id }, logo(l),
			el('div', { class: 'gp-card-body' },
				el('h3', {}, el('a', { href: link(l) }, l.name)),
				el('p', { class: 'gp-place' }, place(l)), badges(l),
				el('p', { class: 'gp-text' }, clip(l.description, 130)),
				chips(l.cats.slice(0, 3).map((c) => c.name)),
				el('div', { class: 'gp-cardfoot' },
					l.lat !== null ? el('button', { type: 'button', class: 'gp-textbtn', onclick: () => focusOn(l) }, 'Show on map', el('span', { class: 'gp-sr' }, ': ' + l.name)) : null,
					el('label', { class: 'gp-tick' }, box, ' Compare', el('span', { class: 'gp-sr' }, ' ' + l.name)))));
	}
	function draw() {
		out.replaceChildren(...shown.slice(0, limit).map(card));
		if (!shown.length) {
			out.append(el('div', { class: 'gp-empty' }, el('h3', {}, 'No listings match'), el('p', {}, 'Try fewer filters or a broader search. If someone is missing, you can add them.'), el('button', { type: 'button', class: 'gp-btn', 'data-gp-open': 'gp-submit' }, 'Submit a listing')));
		} else if (shown.length > limit) {
			out.append(el('button', { type: 'button', class: 'gp-btn gp-line gp-moreresults', onclick: () => { const at = limit; limit += PAGE; draw(); const a = $$('.gp-card h3 a', out)[at]; if (a) { a.focus(); } } }, 'Show more (' + (shown.length - limit) + ' left)'));
		}
	}
	function fill(select, values, all) {
		const v = select.value;
		select.replaceChildren(el('option', { value: '' }, all), ...values.map((x) => el('option', {}, x)));
		select.value = values.includes(v) ? v : '';
	}
	const uniq = (a) => [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y));
	function apply(opts) {
		opts = opts || {};
		fill(F.country, uniq(C.listings.filter((l) => !F.region.value || l.region === F.region.value).map((l) => l.country)), 'All countries');
		fill(F.city, uniq(C.listings.filter((l) => (!F.country.value || l.country === F.country.value) && (!F.region.value || l.region === F.region.value)).map((l) => l.city)), 'All cities');
		const words = fold(q.value).split(/\s+/).filter(Boolean);
		const c = F.category.value;
		shown = C.listings.filter((l) => words.every((w) => l.text.includes(w))
			&& (!c || (c.startsWith('g:') ? l.groups.includes(c.slice(2)) : l.category_ids.includes(+c)))
			&& (!F.offering.value || l.offering_type === F.offering.value)
			&& (!F.type.value || l.org_type === F.type.value)
			&& (!F.sdg.value || l.sdgs.includes(+F.sdg.value))
			&& (!F.region.value || l.region === F.region.value)
			&& (!F.country.value || l.country === F.country.value)
			&& (!F.city.value || l.city === F.city.value)
			&& (!F.seeking.value || l.seeking.includes(F.seeking.value)));
		if (words.length) { const w = fold(q.value.trim()); shown.sort((a, b) => fold(b.name).includes(w) - fold(a.name).includes(w)); }
		limit = PAGE; active = null;
		const n = Object.values(F).filter((s) => s.value).length;
		count.textContent = shown.length + (shown.length === 1 ? ' listing' : ' listings') + (n || words.length ? ' found' : ' in ' + new Set(shown.map((l) => l.country)).size + ' countries');
		clear.hidden = !(n || words.length);
		$('.gp-filter-toggle').textContent = n ? 'Filters (' + n + ')' : 'Filters';
		draw();
		plot(true);
		if (!opts.keepUrl) {
			const p = new URLSearchParams(location.search);
			[['q', q.value.trim()], ...Object.entries(F).map(([k, s]) => ['gp_' + k, s.value])].forEach(([k, v]) => { const key = k === 'q' ? 'gp_q' : k; if (v) { p.set(key, v); } else { p.delete(key); } });
			history.replaceState(null, '', location.pathname + (p.size ? '?' + p : '') + location.hash);
		}
	}
	let t1, t2;
	q.addEventListener('input', () => {
		clearTimeout(t1); clearTimeout(t2);
		t1 = setTimeout(apply, 120);
		// Counted once the visitor has stopped typing, so half-typed words don't inflate the figures.
		t2 = setTimeout(() => { if (q.value.trim().length > 2) { const b = new FormData(); b.set('q', q.value.trim()); b.set('n', shown.length); fetch(C.api + 'search', { method: 'POST', body: b, keepalive: true }).catch(() => {}); } }, 1800);
	});
	Object.values(F).forEach((s) => s.addEventListener('change', () => {
		if (s === F.country && s.value) { F.region.value = region[s.value] || F.region.value; }
		apply();
	}));
	$('#gp-filters').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(t1); apply(); });
	function reset() { q.value = ''; Object.values(F).forEach((s) => { s.value = ''; }); apply(); }
	clear.addEventListener('click', () => { reset(); q.focus(); });
	$('.gp-filter-toggle').addEventListener('click', (e) => { const on = $('#gp-selects').classList.toggle('is-open'); e.currentTarget.setAttribute('aria-expanded', on); });
	$$('[data-view]', $('.gp-view')).forEach((b) => b.addEventListener('click', () => view(b.dataset.view)));
	function view(v) {
		split.dataset.view = v;
		$$('.gp-view button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.view === v));
		if (map) { map.invalidateSize(); plot(true); }
	}

	// The main map
	function setup() {
		if (map || !window.L || !L.markerClusterGroup) { return; }
		map = baseMap('gp-map', { center: [22, 12], zoom: 2, zoomSnap: 0.5, maxBounds: [[-85, -240], [85, 240]] });
		cluster = L.markerClusterGroup({ animate: false, showCoverageOnHover: false, maxClusterRadius: 46, iconCreateFunction: (c) => L.divIcon({ className: 'gp-cluster', html: '<span>' + c.getChildCount() + '</span>', iconSize: [38, 38] }) });
		C.listings.forEach((l) => {
			if (l.lat === null) { return; }
			const m = L.marker([l.lat, l.lng], { icon: pin(), alt: l.name, title: l.name });
			m.bindPopup(() => el('div', { class: 'gp-pop' }, el('strong', {}, l.name), el('p', { class: 'gp-place' }, place(l)), el('p', {}, l.cats.slice(0, 2).map((c) => c.name).join(', ')), el('p', {}, clip(l.description, 110)), el('a', { href: link(l) }, 'View listing')), { maxWidth: 260 });
			m.on('popupopen', () => { active = l.id; m.setIcon(pin(true)); mark(); });
			m.on('popupclose', () => { active = null; m.setIcon(pin()); mark(); });
			markers[l.id] = m;
		});
		map.addLayer(cluster);
	}
	function mark() {
		$$('.gp-card', out).forEach((c) => c.classList.toggle('is-on', +c.dataset.id === active));
		const on = $('.gp-card.is-on', out);
		if (on && out.scrollHeight > out.clientHeight) { out.scrollTo({ top: on.offsetTop - out.offsetTop - 8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
	}
	function plot(move) {
		setup();
		if (!map) { return; }
		cluster.clearLayers();
		const ms = shown.map((l) => markers[l.id]).filter(Boolean);
		cluster.addLayers(ms);
		if (move && ms.length && ms.length < C.listings.length) { map.fitBounds(L.latLngBounds(ms.map((m) => m.getLatLng())), { padding: [40, 40], maxZoom: 6, animate: false }); }
		else if (move) { map.setView([22, 12], Math.max(0.5, Math.min(2, Math.floor(Math.log2(map.getSize().x / 256) * 2) / 2)), { animate: false }); }
	}
	function focusOn(l) {
		if (split.dataset.view === 'list') { view('map'); }
		const m = markers[l.id];
		if (!m) { return; }
		cluster.zoomToShowLayer(m, () => m.openPopup());
		if (innerWidth < 900) { $('.gp-mapwrap').scrollIntoView({ block: 'center' }); }
	}
	$('#gp-place').addEventListener('submit', async (e) => {
		e.preventDefault();
		const v = $('#gp-place-q').value.trim(), s = $('.gp-status', e.target);
		if (!v || !map) { return; }
		s.textContent = 'Looking…';
		try {
			const j = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(v))).json();
			if (!j.length) { s.textContent = 'No place found with that name.'; return; }
			const b = j[0].boundingbox.map(Number);
			map.fitBounds([[b[0], b[2]], [b[1], b[3]]], { maxZoom: 11 });
			s.textContent = '';
		} catch (x) { s.textContent = 'The place search is not answering. Please try again.'; }
	});

	// Compare --------------------------------------------------------------------
	const bar = $('#gp-comparebar');
	function pick(id, on) {
		if (on && picked.size >= 4) { on = false; bar.dataset.full = '1'; } else { delete bar.dataset.full; }
		if (on) { picked.add(id); } else { picked.delete(id); }
		$$('.gp-card').forEach((c) => { const b = $('input[type=checkbox]', c); if (b) { b.checked = picked.has(+c.dataset.id); } });
		bar.hidden = !picked.size;
		$('span', bar).textContent = bar.dataset.full ? 'You can compare up to 4.' : picked.size === 1 ? '1 selected. Pick at least one more.' : picked.size + ' selected';
		$('#gp-compare-open').disabled = picked.size < 2;
	}
	$('#gp-compare-clear').addEventListener('click', () => { picked.clear(); pick(-1, false); });
	$('#gp-compare-open').addEventListener('click', () => {
		const ls = [...picked].map((i) => C.listings.find((l) => l.id === i));
		const rows = [['Location', (l) => place(l) + (l.region ? ' (' + l.region + ')' : '')], ['Type', (l) => l.org_type], ['Main offering', (l) => l.offering_type], ['What they do', (l) => l.description], ['Categories', (l) => l.cats.map((c) => c.name).join(', ')], ['SDGs', (l) => l.sdgs.map((s) => s + '. ' + sdg[s]).join(', ')], ['Looking for', (l) => l.seeking.join(', ')], ['Badges', badges], ['Website', (l) => (web(l.website) ? el('a', { href: l.website, target: '_blank', rel: 'noopener nofollow' }, new URL(l.website).hostname.replace(/^www\./, '')) : null)]];
		$('.gp-tablewrap').replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, el('td', {}), ls.map((l) => el('th', { scope: 'col' }, el('a', { href: link(l) }, l.name))))),
			el('tbody', {}, rows.map(([h, f]) => el('tr', {}, el('th', { scope: 'row' }, h), ls.map((l) => el('td', {}, f(l) || '–')))))));
		$('#gp-compare').showModal();
	});

	// Tabs -----------------------------------------------------------------------
	const tabs = $$('#green-pages [role=tab]');
	const build = {
		connections(box) {
			box.append(el('div', { class: 'gp-panel' }, el('h2', {}, 'How the directory connects'), el('p', {}, 'Pick any category group, SDG or region. The lines show which listings they share, and the thicker the line, the more they share.'),
				el('div', { class: 'gp-net' }), el('p', { class: 'gp-netinfo', role: 'status' })));
			net($('.gp-net', box), $('.gp-netinfo', box));
		},
		opportunities(box) {
			const list = C.opportunities;
			const day = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
			const grid = el('div', { class: 'gp-cards' });
			const kinds = uniq(list.map((o) => o.kind));
			const show = (k) => grid.replaceChildren(...list.filter((o) => !k || o.kind === k).map((o) => el('article', { class: 'gp-card gp-opp' }, el('div', { class: 'gp-card-body' }, el('span', { class: 'gp-badge' }, o.kind), el('h3', {}, el('a', { href: web(o.url), target: '_blank', rel: 'noopener nofollow' }, o.title)), el('p', { class: 'gp-place' }, [o.organisation, o.location].filter(Boolean).join(', ')), el('p', { class: 'gp-text' }, o.description), el('p', { class: 'gp-dates' }, [o.starts_on ? 'Takes place ' + day(o.starts_on) : '', o.deadline ? 'Apply by ' + day(o.deadline) : ''].filter(Boolean).join('. '))))));
			box.append(el('div', { class: 'gp-panel gp-headrow' }, el('div', {}, el('h2', {}, 'Events and opportunities'), el('p', {}, 'Events, grants, awards, accelerators and calls for proposals.')), el('button', { type: 'button', class: 'gp-btn', 'data-gp-open': 'gp-opp' }, 'Post an opportunity')));
			if (!list.length) { box.append(el('div', { class: 'gp-empty' }, el('h3', {}, 'Nothing posted yet'), el('p', {}, 'Know of an event or grant that would help others here? Post it and we will review it.'))); return; }
			if (kinds.length > 1) { box.append(el('div', { class: 'gp-kind' }, el('label', { for: 'gp-kind' }, 'Show'), el('select', { id: 'gp-kind', onchange: (e) => show(e.target.value) }, el('option', { value: '' }, 'Everything'), kinds.map((k) => el('option', {}, k))))); }
			show(''); box.append(grid);
		},
		cases(box) {
			const all = C.listings.flatMap((l) => l.case_studies.map((c) => ({ ...c, l })));
			box.append(el('div', { class: 'gp-panel' }, el('h2', {}, 'Case studies'), el('p', {}, 'Reports, videos and project examples shared by the organisations listed here.')));
			box.append(all.length ? el('div', { class: 'gp-cards' }, all.map((c) => el('article', { class: 'gp-card gp-opp' }, el('div', { class: 'gp-card-body' }, el('span', { class: 'gp-badge' }, c.kind), el('h3', {}, el('a', { href: web(c.url), target: '_blank', rel: 'noopener nofollow' }, c.title)), el('p', { class: 'gp-place' }, el('a', { href: link(c.l) }, c.l.name))))))
				: el('div', { class: 'gp-empty' }, el('h3', {}, 'No case studies yet'), el('p', {}, 'Add links to your reports, videos or projects when you submit or edit a listing.')));
		}
	};
	function tab(name, focus) {
		tabs.forEach((t) => {
			const on = t.id === 'gp-tab-' + name, p = document.getElementById(t.getAttribute('aria-controls'));
			t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; p.hidden = !on;
			if (on && focus) { t.focus(); }
			if (on && build[name] && !p.childElementCount) { build[name](p); }
		});
		history.replaceState(null, '', location.pathname + location.search + (name === 'directory' ? '' : '#' + name));
		if (name === 'directory' && map) { map.invalidateSize(); }
	}
	tabs.forEach((t, i) => {
		t.addEventListener('click', () => tab(t.id.slice(7)));
		t.addEventListener('keydown', (e) => {
			const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
			if (to !== undefined) { e.preventDefault(); tab(tabs[(to + tabs.length) % tabs.length].id.slice(7), true); }
		});
	});

	// Connections: three columns with lines between them
	function net(box, info) {
		const cols = [
			['Category groups', uniq(C.categories.map((c) => c.parent)).map((g) => ({ k: 'g', v: g, t: g }))],
			['SDGs', C.sdgs.map((s) => ({ k: 's', v: s.id, t: s.id + '. ' + s.name }))],
			['Regions', uniq(C.listings.map((l) => l.region)).map((r) => ({ k: 'r', v: r, t: r }))]
		];
		const has = (l, n) => (n.k === 'g' ? l.groups.includes(n.v) : n.k === 's' ? l.sdgs.includes(n.v) : l.region === n.v);
		const all = cols.flatMap((c) => c[1]);
		let on = null;
		const NS = 'http://www.w3.org/2000/svg';
		const svg = document.createElementNS(NS, 'svg');
		svg.setAttribute('aria-hidden', 'true');
		all.forEach((n) => {
			n.c = C.listings.filter((l) => has(l, n)).length;
			n.num = el('span', { class: 'gp-n' }, String(n.c));
			n.el = el('button', { type: 'button', class: 'gp-node', 'aria-pressed': 'false', disabled: !n.c, onclick: () => { on = on === n ? null : n; paint(); } }, el('span', {}, n.t), n.num);
		});
		box.append(svg, ...cols.map((c) => el('div', { class: 'gp-col' }, el('h3', {}, c[0]), c[1].map((n) => n.el))));
		function paint() {
			const base = box.getBoundingClientRect();
			svg.setAttribute('viewBox', '0 0 ' + base.width + ' ' + base.height);
			svg.replaceChildren();
			const set = on ? C.listings.filter((l) => has(l, on)) : C.listings;
			all.forEach((n) => { const c = set.filter((l) => has(l, n)).length; n.num.textContent = c; n.el.classList.toggle('is-off', !!on && !c); n.el.classList.toggle('is-on', n === on); n.el.setAttribute('aria-pressed', n === on); });
			if (getComputedStyle(svg).display !== 'none') {
				const pairs = [[0, 1], [1, 2]];
				pairs.forEach(([a, b]) => cols[a][1].forEach((x) => cols[b][1].forEach((y) => {
					const c = set.filter((l) => has(l, x) && has(l, y)).length;
					if (!c) { return; }
					const p = x.el.getBoundingClientRect(), r = y.el.getBoundingClientRect();
					const x1 = p.right - base.left, y1 = p.top + p.height / 2 - base.top, x2 = r.left - base.left, y2 = r.top + r.height / 2 - base.top, mx = (x1 + x2) / 2;
					const path = document.createElementNS(NS, 'path');
					path.setAttribute('d', `M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`);
					path.setAttribute('stroke-width', Math.min(9, 1 + c * (on ? 0.9 : 0.45)));
					path.setAttribute('class', on ? 'is-on' : '');
					svg.append(path);
				})));
			}
			info.replaceChildren(on ? on.t + ': ' + set.length + (set.length === 1 ? ' listing in ' : ' listings in ') + new Set(set.map((l) => l.country)).size + (new Set(set.map((l) => l.country)).size === 1 ? ' country. ' : ' countries. ') : 'Showing all ' + set.length + ' listings.');
			if (on) {
				info.append(el('button', { type: 'button', class: 'gp-textbtn', onclick: () => {
					q.value = ''; Object.values(F).forEach((s) => { s.value = ''; });
					if (on.k === 'g') { F.category.value = 'g:' + on.v; } else if (on.k === 's') { F.sdg.value = on.v; } else { F.region.value = on.v; }
					tab('directory', true); apply();
				} }, 'See them in the directory'));
			}
		}
		paint();
		let w = box.clientWidth;
		new ResizeObserver(() => { if (box.clientWidth && box.clientWidth + '/' + box.clientHeight !== w) { w = box.clientWidth + '/' + box.clientHeight; paint(); } }).observe(box);
	}

	// Start: filters can come from the address, so a filtered view can be shared.
	const p = new URLSearchParams(location.search);
	q.value = p.get('gp_q') || '';
	if (p.get('gp_region')) { F.region.value = p.get('gp_region'); }
	fill(F.country, uniq(C.listings.map((l) => l.country)), 'All countries');
	fill(F.city, uniq(C.listings.map((l) => l.city)), 'All cities');
	Object.entries(F).forEach(([k, s]) => { const v = p.get('gp_' + k); if (v) { s.value = v; if (s.selectedIndex < 0) { s.value = ''; } } });
	apply({ keepUrl: true });
	if (Object.values(F).some((s) => s.value)) { $('#gp-selects').classList.add('is-open'); }
	const h = location.hash.slice(1);
	if (build[h] && $('#gp-tab-' + h)) { tab(h); }
})();
