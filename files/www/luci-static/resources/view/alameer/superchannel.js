'use strict';
'require view';
'require rpc';
'require ui';

var callSysinfo = rpc.declare({ object: 'alameer', method: 'sysinfo', expect: { '': {} } });
var callSuper = rpc.declare({
	object: 'alameer',
	method: 'superchannel',
	params: [ 'country', 'txpower', 'ack', 'revert' ]
});

var COUNTRIES = [ 'JP', 'US', 'DE', 'ZZ' ];

return view.extend({
	load: function () {
		return callSysinfo();
	},

	render: function (info) {
		var self = this;
		var country = E('select', { class: 'cbi-input-select' },
			COUNTRIES.map(function (c) { return E('option', { value: c }, c); }));
		country.value = COUNTRIES.indexOf(info.country) >= 0 ? info.country : 'ZZ';

		var power = E('input', { type: 'number', min: 5, max: 30, value: 20, class: 'cbi-input-text' });
		var ack = E('input', { type: 'checkbox' });

		var applyFn = function () {
			if (!ack.checked) {
				ui.addNotification(null, E('p', 'يجب الإقرار بتحمل المسؤولية أولاً.'), 'warning');
				return;
			}
			return callSuper(country.value, parseInt(power.value, 10), true, false).then(function (r) {
				if (r && r.ok) {
					ui.addNotification(null, E('p', 'تم تطبيق الدولة ' + country.value + ' وقوة ' + power.value + ' dBm.'), 'info');
				} else {
					ui.addNotification(null, E('p', 'فشل: ' + ((r && r.error) || 'unknown')), 'danger');
				}
			});
		};

		var revertFn = function () {
			return callSuper('', 0, false, true).then(function (r) {
				ui.addNotification(null, E('p', r && r.ok ? 'تم استرجاع الإعداد السابق.' : 'فشل الاسترجاع.'),
					r && r.ok ? 'info' : 'danger');
			});
		};

		return E('div', {}, [
			E('div', { class: 'alm-card alm-warn' }, [
				E('h3', {}, 'تحذير قانوني'),
				E('p', {}, 'رفع قوة البث أو فتح قنوات إضافية قد يخالف الأنظمة في بلدك. أنت وحدك المسؤول عن الالتزام بها.')
			]),
			E('div', { class: 'alm-card' }, [
				E('h3', {}, 'Superchannel'),
				E('p', {}, 'الدولة الحالية: ' + (info.country || 'غير محددة')),
				E('div', { style: 'margin:0.5rem 0' }, [ E('label', {}, 'رمز الدولة  '), country ]),
				E('div', { style: 'margin:0.5rem 0' }, [ E('label', {}, 'قوة البث (dBm, 5 - 30)  '), power ]),
				E('label', { style: 'display:block;margin:0.7rem 0' }, [
					ack, ' أقرّ بأنني أتحمل المسؤولية القانونية عن هذا الإعداد'
				]),
				E('div', { style: 'display:flex;gap:0.6rem;flex-wrap:wrap' }, [
					E('button', { class: 'alm-btn', click: ui.createHandlerFn(self, applyFn) }, 'تطبيق'),
					E('button', { class: 'alm-btn', click: ui.createHandlerFn(self, revertFn) }, 'استرجاع السابق')
				])
			])
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
