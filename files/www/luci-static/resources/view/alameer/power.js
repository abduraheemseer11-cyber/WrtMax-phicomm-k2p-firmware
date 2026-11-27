'use strict';
'require view';
'require rpc';
'require poll';

var callSysinfo = rpc.declare({ object: 'alameer', method: 'sysinfo', expect: { '': {} } });

function fmtUptime(s) {
	s = parseInt(s, 10) || 0;
	var d = Math.floor(s / 86400);
	var h = Math.floor((s % 86400) / 3600);
	var m = Math.floor((s % 3600) / 60);
	return (d ? d + 'd ' : '') + h + 'h ' + m + 'm';
}

return view.extend({
	load: function () {
		return callSysinfo();
	},

	render: function (info) {
		var cells = {};
		var kpi = function (key, label) {
			cells[key] = E('b', {}, '-');
			return E('div', {}, [ E('span', {}, label), cells[key] ]);
		};

		var update = function (d) {
			cells.cpu.textContent = d.cpu_mhz + ' MHz (ثابت)';
			cells.mem.textContent = Math.round((d.mem_total_kb - d.mem_available_kb) / 1024) +
				' / ' + Math.round(d.mem_total_kb / 1024) + ' MB';
			cells.load.textContent = d.load;
			cells.up.textContent = fmtUptime(d.uptime);
		};

		update(info);

		poll.add(function () {
			return callSysinfo().then(update);
		}, 3);
		poll.start();

		return E('div', {}, [
			E('div', { class: 'alm-card' }, [
				E('h3', {}, 'Power'),
				E('div', { class: 'alm-kpi' }, [
					kpi('cpu', 'المعالج'),
					kpi('mem', 'الذاكرة'),
					kpi('load', 'الحمل (1 دقيقة)'),
					kpi('up', 'مدة التشغيل')
				])
			]),
			E('div', { class: 'alm-card' }, [
				E('h3', {}, 'التردد'),
				E('p', {}, 'معالج MT7621AT يعمل بتردد ثابت عتادياً عند 880 MHz، لذلك لا يمكن تغيير التردد من الواجهة.'),
				E('button', { class: 'alm-btn', disabled: 'disabled' }, '880 MHz (ثابت)')
			])
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
