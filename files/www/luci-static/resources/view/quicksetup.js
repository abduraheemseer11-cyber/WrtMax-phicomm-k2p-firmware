'use strict';
'require view';
'require form';
'require uci';
'require rpc';
'require ui';

var callApplyVlan = rpc.declare({
	object: 'quicksetup',
	method: 'apply_vlan',
	params: [ 'vid' ],
	expect: { status: '' }
});

return view.extend({
	load: function() {
		return Promise.all([
			uci.load('network'),
			uci.load('wireless')
		]);
	},

	render: function() {
		var m, s, o;
		var self = this;

		var radio2g = null, radio5g = null;
		var iface2g = null, iface5g = null;

		uci.sections('wireless', 'wifi-device', function(sec) {
			if (sec.band === '2g' || sec.hwmode === '11g' || sec.hwmode === '11ng')
				radio2g = sec['.name'];
			else if (sec.band === '5g' || sec.hwmode === '11a' || sec.hwmode === '11na')
				radio5g = sec['.name'];
		});

		if (!radio2g) radio2g = 'radio0';
		if (!radio5g) radio5g = 'radio1';

		uci.sections('wireless', 'wifi-iface', function(sec) {
			if (sec.device === radio2g && !iface2g)
				iface2g = sec['.name'];
			else if (sec.device === radio5g && !iface5g)
				iface5g = sec['.name'];
		});

		m = new form.Map('network', _('Quick Setup'),
			_('Configure IPv4, 2.4GHz & 5GHz Wireless, and VLAN settings.'));

		// 1. IPv4 Only Section
		s = m.section(form.NamedSection, 'lan', 'interface', _('IPv4 Settings'));
		s.addremove = false;

		o = s.option(form.Value, 'ipaddr', _('IPv4 Address'));
		o.datatype = 'ip4addr';
		o.rmempty = false;

		// 2. 2.4GHz Wireless Settings
		if (iface2g && radio2g) {
			var s2g = m.section(form.NamedSection, iface2g, 'wifi-iface', _('2.4GHz Settings'));
			s2g.uciconfig = 'wireless';
			s2g.addremove = false;

			o = s2g.option(form.Value, 'ssid', _('ESSID'));
			o.rmempty = false;

			o = s2g.option(form.ListValue, 'channel', _('Channel'));
			o.ucisection = radio2g;
			o.value('auto', _('Auto'));
			for (var ch = 1; ch <= 13; ch++) {
				o.value(String(ch), _('Channel ') + ch);
			}

			o = s2g.option(form.ListValue, 'htmode', _('Width'));
			o.ucisection = radio2g;
			o.value('HT20', '20 MHz');
			o.value('HT40', '40 MHz');
		}

		// 3. 5GHz Wireless Settings
		if (iface5g && radio5g) {
			var s5g = m.section(form.NamedSection, iface5g, 'wifi-iface', _('5GHz Settings'));
			s5g.uciconfig = 'wireless';
			s5g.addremove = false;

			o = s5g.option(form.Value, 'ssid', _('ESSID'));
			o.rmempty = false;

			o = s5g.option(form.ListValue, 'channel', _('Channel'));
			o.ucisection = radio5g;
			o.value('auto', _('Auto'));
			[36, 40, 44, 48, 52, 56, 60, 64, 149, 153, 157, 161, 165].forEach(function(ch) {
				o.value(String(ch), _('Channel ') + ch);
			});

			o = s5g.option(form.ListValue, 'htmode', _('Width'));
			o.ucisection = radio5g;
			o.value('HT20', '20 MHz');
			o.value('HT40', '40 MHz');
			o.value('VHT80', '80 MHz');
		}

		// 4. Add VLAN Section
		var sVlan = m.section(form.NamedSection, 'lan', 'interface', _('VLAN'));
		sVlan.addremove = false;

		var vlanDummy = sVlan.option(form.DummyValue, '_add_vlan_btn', '');
		vlanDummy.rawhtml = true;
		vlanDummy.render = function() {
			return E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, ''),
				E('div', { 'class': 'cbi-value-field' }, [
					E('button', {
						'type': 'button',
						'class': 'btn cbi-button cbi-button-add',
						'id': 'btn-show-vlan',
						'click': function(ev) {
							ev.preventDefault();
							var box = document.getElementById('vlan-id-container');
							if (box) box.style.display = (box.style.display === 'none') ? 'block' : 'none';
						}
					}, _('Add VLAN')),
					E('div', {
						'id': 'vlan-id-container',
						'style': 'display:none; margin-top: 12px;'
					}, [
						E('label', { 'style': 'font-weight:bold; margin-right:10px;' }, _('VLAN ID')),
						E('input', {
							'type': 'number',
							'id': 'quicksetup-vlan-id',
							'class': 'cbi-input-text',
							'min': '1',
							'max': '4094',
							'placeholder': '1 - 4094'
						})
					])
				])
			]);
		};

		// Custom Footer Buttons: Save & Apply | Save | Reset
		return m.render().then(function(node) {
			var footer = node.querySelector('.cbi-page-actions');
			if (footer) {
				footer.innerHTML = '';

				var saveApplyBtn = E('button', {
					'type': 'button',
					'class': 'btn cbi-button cbi-button-apply',
					'click': function() {
						self.applyQuickSetup(m);
					}
				}, _('Save & Apply'));

				var saveBtn = E('button', {
					'type': 'button',
					'class': 'btn cbi-button cbi-button-save',
					'style': 'margin-left: 8px;',
					'click': function() {
						m.save();
					}
				}, _('Save'));

				var resetBtn = E('button', {
					'type': 'button',
					'class': 'btn cbi-button cbi-button-reset',
					'style': 'margin-left: 8px;',
					'click': function() {
						m.reset();
						var vInput = document.getElementById('quicksetup-vlan-id');
						if (vInput) vInput.value = '';
					}
				}, _('Reset'));

				footer.appendChild(saveApplyBtn);
				footer.appendChild(saveBtn);
				footer.appendChild(resetBtn);
			}
			return node;
		});
	},

	applyQuickSetup: function(m) {
		var vlanInput = document.getElementById('quicksetup-vlan-id');
		var vid = vlanInput ? vlanInput.value.trim() : '';

		return m.save().then(function() {
			return uci.apply();
		}).then(function() {
			if (vid !== '') {
				return callApplyVlan(vid);
			}
		}).then(function() {
			ui.addNotification(null, E('p', _('Configuration saved and applied.')), 'info');
		}).catch(function(err) {
			ui.addNotification(null, E('p', _('Error applying configuration: ') + err.message), 'danger');
		});
	},

	handleSave: null,
	handleSaveApply: null,
	handleReset: null
});
