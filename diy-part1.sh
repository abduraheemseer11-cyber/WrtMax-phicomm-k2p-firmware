#!/bin/bash
#
# Copyright (c) 2019-2020 P3TERX <https://p3terx.com>
#
# This is free software, licensed under the MIT License.
# See /LICENSE for more information.
#
# https://github.com/P3TERX/Actions-OpenWrt
# File name: diy-part1.sh
# Description: OpenWrt DIY script part 1 (Before Update feeds)
#

# Remove default argon theme to avoid conflicts
rm -rf feeds/luci/themes/luci-theme-argon
rm -rf feeds/luci/applications/luci-app-argon-config

# Select compatible Argon branch based on OpenWrt/ImmortalWrt branch
if grep -q "21.02" Makefile 2>/dev/null || [ "$REPO_BRANCH" = "openwrt-21.02" ]; then
    git clone -b 18.06 https://github.com/jerrykuku/luci-theme-argon.git package/luci-theme-argon
    git clone -b 18.06 https://github.com/jerrykuku/luci-app-argon-config.git package/luci-app-argon-config
else
    git clone https://github.com/jerrykuku/luci-theme-argon.git package/luci-theme-argon
    git clone https://github.com/jerrykuku/luci-app-argon-config.git package/luci-app-argon-config
fi
