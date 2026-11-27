'use strict';
'require view';
'require rpc';
'require uci';
'require ui';
'require poll';

var callPorts = rpc.declare({ object: 'alameer', method: 'ports', expect: { '': {} } });
var callLog = rpc.declare({ object: 'alameer', method: 'loopstatus', expect: { '': {} } });
var callSetLoop = rpc.declare({
	object: 'alameer',
	method: 'setloop',
	params: [ 'enabled', 'uplink', 'pps_limit', 'mcast_limit', 'window', 'isolate_seconds' ]
});

var PORT_NAMES = [ 'wan', 'lan1', 'lan2', 'lan3', 'lan4' ];
var INTERVAL = 3;

return view.extend({
	load: function () {
		return Promise.all([ uci.load('alameer'), callPorts(), callLog() ]);
	},

	render: function (data) {
		var self = this;
		var g = function (opt, def) { return uci.get('alameer', 'loopguard', opt) || def; };
		var prev = {};
		var rows = {};

		var table = E('table', { class: 'alm-table' }, [
			E('tr', {}, [ E('th', {}, 'المنفذ'), E('th', {}, 'الحالة'), E('th', {}, 'السرعة'),
				E('th', {}, 'RX pps'), E('th', {}, 'Multicast/s') ])
		]);

		var paintPorts = function (d) {
			(d.ports || []).forEach(function (p) {
				var r = rows[p.name];
				if (!r) {
					r = { name: E('td', {}, p.name), state: E('td', {}), speed: E('td', {}),
						pps: E('td', {}), mc: E('td', {}) };
					rows[p.name] = r;
					table.appendChild(E('tr', {}, [ r.name, r.state, r.speed, r.pps, r.mc ]));
				}
				var old = prev[p.name] || { rx: p.rx_packets, mc: p.multicast };
				r.state.textContent = p.carrier ? 'متصل' : 'منفصل';
				r.speed.textContent = p.speed > 0 ? p.speed + ' Mbps' : '-';
				r.pps.textContent = Math.max(0, Math.round((p.rx_packets - old.rx) / INTERVAL));
				r.mc.textContent = Math.max(0, Math.round((p.multicast - old.mc) / INTERVAL));
				prev[p.name] = { rx: p.rx_packets, mc: p.multicast };
			});
		};

		var logBox = E('pre', {
			style: 'max-height:260px;overflow:auto;background:#0c0f1d;color:#e6eaff;padding:0.6rem;border-radius:8px;white-space:pre-wrap'
		}, '');

		var paintLog = function (d) {
			var iso = (d.isolated || []).map(function (x) { return x.port; });
			var lines = (d.lines || []).map(function (x) { return x.line; });
			logBox.textContent = (iso.length ? 'معزول حالياً: ' + iso.join(', ') + '\n' : '') +
				(lines.join('\n') || 'لا توجد أحداث بعد.');
		};

		var en = E('select', { class: 'cbi-input-select' }, [
			E('option', { value: '1' }, 'مفعّل'),
			E('option', { value: '0' }, 'معطّل')
		]);
		en.value = g('enabled', '1');

		var up = E('select', { class: 'cbi-input-select' },
			PORT_NAMES.map(function (p) { return E('option', { value: p }, p); }));
		up.value = g('uplink', 'wan');

		var pps = E('input', { type: 'number', class: 'cbi-input-text', value: g('pps_limit', '30000') });
		var mc = E('input', { type: 'number', class: 'cbi-input-text', value: g('mcast_limit', '1500') });
		var win = E('input', { type: 'number', class: 'cbi-input-text', value: g('window', '3') });
		var iso = E('input', { type: 'number', class: 'cbi-input-text', value: g('isolate_seconds', '60') });

		var labelled = function (text, el) {
			return E('div', { style: 'margin:0.45rem 0' }, [ E('label', { style: 'display:block' }, text), el ]);
		};

		var save = E('button', {
			class: 'alm-btn',
			click: ui.createHandlerFn(self, function () {
				return callSetLoop(parseInt(en.value, 10), up.value,
					parseInt(pps.value, 10), parseInt(mc.value, 10),
					parseInt(win.value, 10), parseInt(iso.value, 10)
				).then(function (r) {
					if (r && r.ok) {
						ui.addNotification(null, E('p', 'تم الحفظ وإعادة تشغيل حارس الحلقات.'), 'info');
					} else {
						ui.addNotification(null, E('p', 'فشل: ' + ((r && r.error) || 'unknown')), 'danger');
					}
				});
			})
		}, 'حفظ');

		paintPorts(data[1]);
		paintLog(data[2]);

		poll.add(function () {
			return Promise.all([ callPorts(), callLog() ]).then(function (res) {
				paintPorts(res[0]);
				paintLog(res[1]);
			});
		}, INTERVAL);
		poll.start();

		return E('div', {}, [
			E('div', { class: 'alm-card' }, [
				E('h3', {}, 'Loop Guard'),
				table
			]),
			E('div', { class: 'alm-card' }, [
				E('h3', {}, 'سجل الأحداث'),
				logBox
			]),
			E('div', { class: 'alm-card' }, [
				E('h3', {}, 'الإعدادات'),
				labelled('الحالة', en),
				labelled('المنفذ الرئيسي (لا يُعزل أبداً)', up),
				labelled('حد الحزم الكلي (pps)', pps),
				labelled('حد Multicast (pps لكل منفذ)', mc),
				labelled('عدد الثواني المتتالية قبل العزل', win),
				labelled('مدة العزل بالثواني', iso),
				E('div', { style: 'margin-top:0.7rem' }, [ save ])
			])
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
