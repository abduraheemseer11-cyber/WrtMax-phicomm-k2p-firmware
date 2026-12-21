'use strict';
'require view';
'require form';
'require uci';
'require rpc';
'require ui';

var callApplyVlan = rpc.declare({
	object: 'quicksetup',
	method: 'apply_vlan',
	params: ['vid'],
	expect: { result: '' }
});

var callGetVlan = rpc.declare({
	object: 'quicksetup',
	method: 'get_vlan',
	expect: { vid: '' }
});

return view.extend({
	load: function() {
		return Promise.all([
			uci.load('network'),
			uci.load('wireless'),
			callGetVlan().catch(function() { return { vid: '' }; })
		]);
	},

	render: function(data) {
		var currentVid = (data[2] && data[2].vid) ? String(data[2].vid) : '';
		var vlanExpanded = (currentVid !== '');

		var m = new form.Map('network', _('Quick Setup'),
			_('Configure IPv4 address, 2.4GHz / 5GHz wireless settings, and optional VLAN bridging.'));

		/* 1. IPv4 Only */
		var sLan = m.section(form.NamedSection, 'lan', 'interface', _('IPv4 Settings'));
		sLan.anonymous = true;
		sLan.addremove = false;

		var oIp = sLan.option(form.Value, 'ipaddr', _('IPv4 Address'));
		oIp.datatype = 'ip4addr';
		oIp.rmempty = false;

		/* 2. Wireless 2.4GHz & 5GHz */
		var sWifi = m.section(form.TypedSection, 'wifi-iface', _('Wireless Settings'));
		sWifi.anonymous = true;
		sWifi.addremove = false;
		sWifi.uciconfig = 'wireless';

		sWifi.filter = function(section_id) {
			var dev = uci.get('wireless', section_id, 'device');
			return (dev === 'radio0' || dev === 'radio1');
		};

		sWifi.renderSectionAdd = function() { return E([]); };

		var oBand = sWifi.option(form.DummyValue, '_band', _('Band'));
		oBand.cfgvalue = function(section_id) {
			var dev = uci.get('wireless', section_id, 'device');
			var band = dev ? uci.get('wireless', dev, 'band') : '';
			if (band === '5g' || dev === 'radio1')
				return '5GHz';
			return '2.4GHz';
		};

		var oSsid = sWifi.option(form.Value, 'ssid', _('ESSID'));
		oSsid.rmempty = false;

		var oChan = sWifi.option(form.ListValue, 'channel', _('Channel'));
		oChan.uciconfig = 'wireless';
		oChan.value('auto', _('Auto'));
		[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].forEach(function(ch) {
			oChan.value(String(ch), String(ch) + ' (2.4GHz)');
		});
		[36, 40, 44, 48, 52, 56, 60, 64, 149, 153, 157, 161, 165].forEach(function(ch) {
			oChan.value(String(ch), String(ch) + ' (5GHz)');
		});
		oChan.cfgvalue = function(section_id) {
			var dev = uci.get('wireless', section_id, 'device');
			return dev ? (uci.get('wireless', dev, 'channel') || 'auto') : 'auto';
		};
		oChan.write = function(section_id, formvalue) {
			var dev = uci.get('wireless', section_id, 'device');
			if (dev)
				uci.set('wireless', dev, 'channel', formvalue);
		};

		var oWidth = sWifi.option(form.ListValue, 'htmode', _('Width'));
		oWidth.uciconfig = 'wireless';
		oWidth.value('HT20', '20MHz');
		oWidth.value('HT40', '40MHz');
		oWidth.value('VHT20', '20MHz (VHT)');
		oWidth.value('VHT40', '40MHz (VHT)');
		oWidth.value('VHT80', '80MHz (VHT)');
		oWidth.cfgvalue = function(section_id) {
			var dev = uci.get('wireless', section_id, 'device');
			return dev ? (uci.get('wireless', dev, 'htmode') || 'HT20') : 'HT20';
		};
		oWidth.write = function(section_id, formvalue) {
			var dev = uci.get('wireless', section_id, 'device');
			if (dev)
				uci.set('wireless', dev, 'htmode', formvalue);
		};

		/* 3. Add VLAN Section */
		var vlanInput = E('input', {
			'type': 'number',
			'id': 'wrtmax-vlan-id',
			'class': 'cbi-input-text',
			'min': '1',
			'max': '4094',
			'placeholder': '1 - 4094',
			'value': currentVid
		});

		var vlanFieldRow = E('div', {
			'class': 'cbi-value',
			'style': vlanExpanded ? 'margin-top: 12px;' : 'display: none; margin-top: 12px;'
		}, [
			E('label', { 'class': 'cbi-value-title', 'for': 'wrtmax-vlan-id' }, _('VLAN ID')),
			E('div', { 'class': 'cbi-value-field' }, [ vlanInput ])
		]);

		var addVlanBtn = E('button', {
			'type': 'button',
			'class': 'btn cbi-button cbi-button-add',
			'click': function(ev) {
				ev.preventDefault();
				vlanExpanded = true;
				vlanFieldRow.style.display = '';
				vlanInput.focus();
			}
		}, _('Add VLAN'));

		var vlanSectionEl = E('div', { 'class': 'cbi-section' }, [
			E('h3', {}, _('VLAN Configuration')),
			E('div', { 'class': 'cbi-section-node' }, [
				E('div', { 'class': 'cbi-value' }, [
					E('label', { 'class': 'cbi-value-title' }, _('VLAN')),
					E('div', { 'class': 'cbi-value-field' }, [ addVlanBtn ])
				]),
				vlanFieldRow
			])
		]);

		this._map = m;
		this._vlanInput = vlanInput;
		this._vlanFieldRow = vlanFieldRow;
		this._currentVid = currentVid;

		return m.render().then(function(mapEl) {
			mapEl.appendChild(vlanSectionEl);
			return mapEl;
		});
	},

	handleSave: function(ev) {
		var m = this._map;
		var vlanInput = this._vlanInput;
		var vidVal = (vlanInput && vlanInput.value) ? vlanInput.value.trim() : '';

		if (vidVal !== '') {
			var num = parseInt(vidVal, 10);
			if (isNaN(num) || num < 1 || num > 4094) {
				ui.addNotification(null, E('p', _('VLAN ID must be between 1 and 4094.')), 'error');
				return Promise.reject(new Error('Invalid VLAN ID'));
			}
		}

		return m.save().then(function() {
			return uci.save();
		}).then(function() {
			if (vidVal !== '') {
				return callApplyVlan(vidVal);
			}
		});
	},

	handleSaveApply: function(ev, mode) {
		return this.handleSave(ev).then(function() {
			ui.changes.apply(mode == '0');
		});
	},

	handleReset: function(ev) {
		if (this._vlanInput) {
			this._vlanInput.value = this._currentVid || '';
			if (!this._currentVid && this._vlanFieldRow) {
				this._vlanFieldRow.style.display = 'none';
			}
		}
		return this._map.reset();
	}
});
