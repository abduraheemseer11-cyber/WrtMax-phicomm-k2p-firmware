'use strict';
'require view';
'require rpc';
'require ui';

var callSurvey = rpc.declare({ object: 'alameer', method: 'survey', expect: { '': {} } });

function chanOf(freq) {
	return freq < 3000 ? Math.round((freq - 2407) / 5) : Math.round((freq - 5000) / 5);
}

return view.extend({
	load: function () {
		return callSurvey();
	},

	render: function (data) {
		var self = this;
		var canvas = E('canvas', {
			width: 720, height: 260,
			style: 'width:100%;max-width:720px;background:#0c0f1d;border-radius:8px'
		});
		var advice = E('p', {}, '');

		var draw = function (list) {
			var ctx = canvas.getContext('2d');
			ctx.clearRect(0, 0, 720, 260);
			ctx.font = '12px system-ui, sans-serif';
			ctx.strokeStyle = '#26304f';
			ctx.fillStyle = '#8f99c2';
			for (var i = 0; i <= 4; i++) {
				var y = 20 + i * 50;
				ctx.beginPath();
				ctx.moveTo(40, y);
				ctx.lineTo(710, y);
				ctx.stroke();
				ctx.fillText((100 - i * 25) + '%', 4, y + 4);
			}
			var w = Math.max(8, Math.floor(660 / Math.max(list.length, 1)) - 6);
			list.forEach(function (s, idx) {
				var h = Math.max(2, s.busy * 2);
				var x = 46 + idx * (w + 6);
				ctx.fillStyle = s.busy > 60 ? '#ff5d7a' : (s.busy > 30 ? '#ffb020' : '#5fb4ff');
				ctx.fillRect(x, 220 - h, w, h);
				ctx.fillStyle = '#8f99c2';
				ctx.fillText(String(chanOf(s.freq)), x, 240);
			});
		};

		var summary = function (list) {
			var best = function (iface) {
				var c = list.filter(function (s) { return s.iface === iface; });
				c.sort(function (a, b) { return a.busy - b.busy; });
				return c[0];
			};
			var b24 = best('wlan0');
			var b5 = best('wlan1');
			var parts = [];
			if (b24) parts.push('أفضل قناة 2.4G: ' + chanOf(b24.freq) + ' (انشغال ' + b24.busy + '%)');
			if (b5) parts.push('أفضل قناة 5G: ' + chanOf(b5.freq) + ' (انشغال ' + b5.busy + '%)');
			advice.textContent = parts.join(' - ') || 'لا توجد بيانات مسح بعد.';
		};

		var refresh = function () {
			return callSurvey().then(function (r) {
				var list = (r && r.survey) || [];
				draw(list);
				summary(list);
			});
		};

		var list = data.survey || [];
		draw(list);
		summary(list);

		return E('div', {}, [
			E('div', { class: 'alm-card' }, [
				E('h3', {}, 'Spectrum'),
				E('p', {}, 'نسبة الانشغال (Busy %) لكل قناة مرصودة بواسطة MT7615DN.'),
				canvas,
				advice,
				E('div', { style: 'margin-top:0.6rem' }, [
					E('button', { class: 'alm-btn', click: ui.createHandlerFn(self, refresh) }, 'إعادة المسح')
				])
			])
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
