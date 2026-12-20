# WrtMax Firmware (Phicomm K2P / K2T)

Custom automated firmware build based on [ImmortalWrt](https://github.com/immortalwrt/immortalwrt) via GitHub Actions CI, tailored with **WrtMax** branding, pre-configured network/wireless defaults, and a built-in **Quick Setup** interface.

## Default Firmware Specifications

* **Branding / Hostname:** `WrtMax` (Argon & Bootstrap themes)
* **Language:** English only (Chinese translations removed)
* **Network & Ports:**
  * WAN port merged into LAN bridge (`br-lan`)
  * Default IPv4 Address: `192.168.1.20` (`255.255.255.0`)
  * `wan` and `wan6` interfaces removed
  * DHCPv4 and DHCPv6 disabled by default
* **Firewall & Security:**
  * All extra ports closed by default
  * Only Port `80` (HTTP) is open by default; Port `443` (HTTPS) is pre-configured and opens when enabled in settings
* **Default Wireless Configuration:**
  * **2.4GHz:** SSID `AbduRaheem_2G` | Open (No password) | Channel `6` (2437 MHz) | Width `20MHz` | Country `CA` | Max Power `27 dBm` | Mode `Access Point`
  * **5GHz:** SSID `AbduRaheem_5G` | Open (No password) | Channel `36` (5180 MHz) | Width `40MHz` | Country `CA` | Max Power `23 dBm` | Mode `Access Point (WDS)`
* **Quick Setup Menu:**
  * Located at the top of the LuCI sidebar
  * Provides quick configuration for IPv4 address, 2.4GHz & 5GHz (ESSID, Channel, Width), and automated 802.1q VLAN + Bridge (`Pro<VID>`) + Unmanaged Interface (`VLAN<VID>`) provisioning bound to wireless interfaces.

## Flashing Instructions (Breed Bootloader)

1. Boot your Phicomm K2P into the **Breed** recovery bootloader.
2. Select the **Generic (公版)** flash layout.
3. Upload the compiled `.bin` firmware image and flash.
4. Once booted, access the web interface at `http://192.168.1.20` (Default username: `root`, Default password: `password`).

## Credits

* [ImmortalWrt](https://github.com/immortalwrt/immortalwrt)
* [OpenWrt](https://github.com/openwrt/openwrt)
* [P3TERX/Actions-OpenWrt](https://github.com/P3TERX/Actions-OpenWrt)
* [jerrykuku/luci-theme-argon](https://github.com/jerrykuku/luci-theme-argon)
