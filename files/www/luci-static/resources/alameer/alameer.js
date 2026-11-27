/* Alameer layer for LuCI: top bar with brand, and a slide-out drawer on small screens.
   Loaded by the patched header.ut (see scripts/inject-theme-assets.sh). */
(function () {
	'use strict';

	/* Change these two to rebrand the UI (and replace logo.png). */
	var BRAND = 'WrtMax Firmware Solutions';
	var SUPPORT = '776 538 297';

	var base = ((document.currentScript && document.currentScript.src) || '')
		.replace(/alameer\/alameer\.js.*$/, 'alameer/');

	function build() {
		if (document.getElementById('alm-topbar')) return;

		var bar = document.createElement('header');
		bar.id = 'alm-topbar';
		bar.innerHTML =
			'<button id="alm-burger" type="button" aria-label="Menu">&#9776;</button>' +
			'<img src="' + base + 'logo.png" alt="">' +
			'<span class="alm-title">Alameer Tools</span>' +
			'<span class="alm-brand">' + BRAND + ' &middot; ' + SUPPORT + '</span>';
		document.body.insertBefore(bar, document.body.firstChild);

		document.getElementById('alm-burger').addEventListener('click', function () {
			document.body.classList.toggle('alm-drawer-open');
		});

		document.addEventListener('click', function (e) {
			if (!document.body.classList.contains('alm-drawer-open')) return;
			var menu = document.getElementById('menubar');
			if (e.target.id !== 'alm-burger' && menu && !menu.contains(e.target)) {
				document.body.classList.remove('alm-drawer-open');
			}
		});
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', build);
	} else {
		build();
	}
})();
