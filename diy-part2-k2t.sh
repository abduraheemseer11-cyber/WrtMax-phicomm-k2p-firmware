#!/bin/bash
#
# File name: diy-part2-k2t.sh
# Description: OpenWrt DIY script part 2 (After Update feeds)
#

# Modify default IP to 192.168.1.20
sed -i 's/192.168.1.1/192.168.1.20/g' package/base-files/files/bin/config_generate

# Modify default Hostname & Brand to WrtMax
sed -i 's/ImmortalWrt/WrtMax/g' package/base-files/files/bin/config_generate
sed -i 's/ImmortalWrt/WrtMax/g' package/base-files/files/etc/openwrt_release 2>/dev/null || true
sed -i 's/ImmortalWrt/WrtMax/g' feeds/luci/themes/luci-theme-argon/luasrc/view/themes/argon/header.htm 2>/dev/null || true
sed -i 's/ImmortalWrt/WrtMax/g' feeds/luci/themes/luci-theme-argon/luasrc/view/themes/argon/footer.htm 2>/dev/null || true
sed -i 's/ImmortalWrt/WrtMax/g' feeds/luci/themes/luci-theme-bootstrap/luasrc/view/themes/bootstrap/header.htm 2>/dev/null || true
sed -i 's/ImmortalWrt/WrtMax/g' feeds/luci/themes/luci-theme-bootstrap/luasrc/view/themes/bootstrap/footer.htm 2>/dev/null || true

# Max connections
sed -i '/customized in this file/a net.netfilter.nf_conntrack_max=65535' package/base-files/files/etc/sysctl.conf

# Set default theme to Argon
sed -i 's/luci-theme-bootstrap/luci-theme-argon/g' feeds/luci/collections/luci/Makefile
sed -i 's/luci-theme-bootstrap/luci-theme-argon/g' feeds/luci/collections/luci-nginx/Makefile
sed -i 's/luci-theme-bootstrap/luci-theme-argon/g' feeds/luci/collections/luci-ssl-nginx/Makefile
sed -i "s/luci-static\/bootstrap/luci-static\/argon/g" feeds/luci/modules/luci-base/root/etc/config/luci

# Set default language to English and remove Chinese translations
sed -i "s/option lang 'auto'/option lang 'en'/g" feeds/luci/modules/luci-base/root/etc/config/luci
sed -i "s/option lang 'zh_cn'/option lang 'en'/g" feeds/luci/modules/luci-base/root/etc/config/luci
find feeds/luci -type f -name "*.zh-cn.lmo" -delete 2>/dev/null || true
find package -type f -name "*zh-cn*" -delete 2>/dev/null || true
