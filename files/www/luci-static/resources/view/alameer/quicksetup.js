'use strict';
'require view';
'require rpc';
'require ui';

var callSysinfo = rpc.declare({ object: 'alameer', method: 'sysinfo', expect: { '': {} } });
var callSetMode = rpc.declare({
	object: 'alameer',
	method: 'setmode',
	params: [ 'mode', 'pppoe_user', 'pppoe_pass', 'sta_ssid', 'sta_key', 'mesh_id', 'mesh_key' ]
});

var MODES = [
	{ id: 'ap',    title: 'Access Point',               desc: 'المنافذ الخمسة في جسر واحد، عنوان 192.168.1.20، بدون DHCP' },
	{ id: 'pppoe', title: 'PPPoE Dial-up',              desc: 'إنترنت عبر WAN مع NAT، وDHCP على lan1 - lan4' },
	{ id: 'wds',   title: 'WDS Bridge',                 desc: 'عميل لاسلكي يمرر الشبكة كاملة إلى الجسر' },
	{ id: 'mesh',  title: 'MESH (802.11s + batman-adv)', desc: 'شبكة ميش مع bat0 مربوط بالجسر' }
];

return view.extend({
	load: function () {
		return callSysinfo();
	},

	render: function (info) {
		var self = this;
		var f = {};
		var current = info.mode || 'ap';

		var field = function (id, label, type) {
			f[id] = E('input', { type: type || 'text', class: 'cbi-input-text' });
			return E('div', { style: 'margin:0.45rem 0' }, [
				E('label', { style: 'display:block;margin-bottom:0.2rem' }, label),
				f[id]
			]);
		};

		var radios = MODES.map(function (m) {
			return E('label', { style: 'display:block;margin:0.5rem 0' }, [
				E('input', { type: 'radio', name: 'alm-mode', value: m.id,
					checked: (m.id === current) ? 'checked' : null }),
				' ', E('b', {}, m.title), ' - ', E('small', {}, m.desc)
			]);
		});

		var apply = E('button', {
			class: 'alm-btn',
			click: ui.createHandlerFn(self, function () {
				var picked = document.querySelector('input[name="alm-mode"]:checked');
				var mode = picked ? picked.value : 'ap';
				return callSetMode(mode,
					f.pppoe_user.value, f.pppoe_pass.value,
					f.sta_ssid.value, f.sta_key.value,
					f.mesh_id.value, f.mesh_key.value
				).then(function (r) {
					if (r && r.ok) {
						ui.addNotification(null, E('p', 'تم تطبيق الوضع: ' + mode + '. قد ينقطع الاتصال لحظات.'), 'info');
					} else {
						ui.addNotification(null, E('p', 'فشل التطبيق: ' + ((r && r.error) || 'unknown')), 'danger');
					}
				});
			})
		}, 'تطبيق الوضع');

		return E('div', {}, [
			E('div', { class: 'alm-card' }, [
				E('h3', {}, 'Quick Setup'),
				E('p', {}, 'الوضع الحالي: ' + current +
					' - SSID 2.4G: ' + (info.ssid_2g || '-') +
					' - SSID 5G: ' + (info.ssid_5g || '-')),
				E('p', {}, 'كلمة مرور الواي فاي: ' + (info.wifi_key || '-'))
			]),
			E('div', { class: 'alm-card' }, [
				E('h3', {}, 'اختر الوضع'),
				E('div', {}, radios)
			]),
			E('div', { class: 'alm-card' }, [
				E('h3', {}, 'بيانات الوضع (عند الحاجة فقط)'),
				field('pppoe_user', 'PPPoE: اسم المستخدم'),
				field('pppoe_pass', 'PPPoE: كلمة المرور', 'password'),
				field('sta_ssid', 'WDS: اسم الشبكة الأصلية'),
				field('sta_key', 'WDS: كلمة مرور الشبكة الأصلية', 'password'),
				field('mesh_id', 'MESH: Mesh ID'),
				field('mesh_key', 'MESH: كلمة المرور (8 أحرف على الأقل)', 'password'),
				E('div', { style: 'margin-top:0.8rem' }, [ apply ])
			])
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
