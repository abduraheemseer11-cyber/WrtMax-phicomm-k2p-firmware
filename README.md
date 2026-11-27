# Phicomm K2P - Alameer Firmware (OpenWrt 23.05.5)

توزيعة فيرموير مخصصة لراوتر **Phicomm K2P (A1/A2 - MediaTek)** مبنية على OpenWrt 23.05.5
(الهدف `ramips/mt7621` والبروفايل `phicomm_k2p`).

## المواصفات

| العنصر | القيمة |
|---|---|
| المعالج | MediaTek MT7621AT ثنائي النواة، 880 MHz |
| الذاكرة | 128 MB DDR3 |
| الفلاش | 16 MB SPI NOR |
| الواي فاي | MT7615DN (2.4G + 5G، DBDC، AC1200 Wave 2) |
| السويتش | 5 منافذ جيجابت عبر DSA (wan, lan1 - lan4) |
| عنوان الإدارة في وضع AP | 192.168.1.20/24 |
| الشبكات الافتراضية | AbduRaheem_2G (قناة 6، HT20) و AbduRaheem_5G (قناة 36، VHT80)، 20 dBm |

كلمة مرور الواي فاي تُولَّد عشوائياً عند أول إقلاع، وتُحفظ في `/etc/config/alameer`، وتظهر في صفحة Quick Setup.

## هيكل المشروع

```
phicomm-k2p-firmware/
├── .github/workflows/build-openwrt.yml   البناء التلقائي
├── config/packages.txt                   قائمة الحزم (FULL tier)
├── scripts/
│   ├── inject-theme-assets.sh            حقن CSS/JS في قالب LuCI header.ut
│   └── build-regdb.sh                    (اختياري) regulatory.db للنطاق ZZ
└── files/                                يُدمج داخل الصورة كما هو
    ├── etc/config/alameer                الإعدادات الافتراضية
    ├── etc/uci-defaults/99-custom-config الإعداد الأول مرة فقط
    ├── etc/init.d/alameer-loopguard      خدمة حارس الحلقات (START=21)
    ├── usr/sbin/alameer-loopguard        منطق كشف العواصف والحلقات
    ├── usr/bin/alameer-mode              تطبيق الأوضاع الأربعة
    ├── usr/bin/alameer-reset-wireless    إنشاء شبكتي AbduRaheem
    ├── usr/bin/alameer-superchannel      تغيير الدولة/القوة مع التراجع
    ├── usr/libexec/rpcd/alameer          جسر JSON-RPC للواجهة
    ├── usr/share/rpcd/acl.d/luci-app-alameer.json
    ├── usr/share/luci/menu.d/luci-app-alameer.json
    └── www/luci-static/resources/
        ├── alameer/                      alameer.css, alameer.js, logo.png
        └── view/alameer/                 quicksetup, spectrum, superchannel, power, loopguard
```

## البناء عبر GitHub Actions (موصى به)

1. ارفع المجلد إلى مستودع GitHub على الفرع `main`.
2. من تبويب **Actions** شغّل **Build Phicomm K2P firmware**، أو انتظر الدفع التالي.
3. بعد نجاح البناء حمّل الـ Artifact، وفيه:
   - `...-initramfs-kernel.bin` للتثبيت الأول عبر Breed أو TFTP
   - `...-squashfs-sysupgrade.bin` للترقيات اللاحقة
   - `SHA256SUMS` للتحقق من سلامة الملفات
4. يرفض البناء أي صورة تتجاوز `MAX_IMAGE_BYTES` (15,000,000 بايت). إن تجاوزها، احذف حزمة من `config/packages.txt`.
5. لتفعيل بناء `regulatory.db` اجعل `BUILD_REGDB` في الملف `build-openwrt.yml` بالقيمة `"true"`.

## البناء محلياً (Linux)

```bash
REPO="$PWD/phicomm-k2p-firmware"
wget https://downloads.openwrt.org/releases/23.05.5/targets/ramips/mt7621/openwrt-imagebuilder-23.05.5-ramips-mt7621.Linux-x86_64.tar.xz
tar -xJf openwrt-imagebuilder-23.05.5-ramips-mt7621.Linux-x86_64.tar.xz
cd openwrt-imagebuilder-23.05.5-ramips-mt7621.Linux-x86_64
bash "$REPO/scripts/inject-theme-assets.sh" "$PWD"
make image PROFILE=phicomm_k2p \
  PACKAGES="$(grep -v '^#' "$REPO/config/packages.txt" | tr '\n' ' ')" \
  FILES="$REPO/files"
```

الصور الناتجة في `bin/targets/ramips/mt7621/`.

## التثبيت على الجهاز

- احفظ نسخة كاملة من الفلاش الأصلي قبل أي عملية.
- ثبّت ملف `initramfs-kernel.bin` عبر Breed أو TFTP كما في دليل OpenWrt الرسمي لـ Phicomm K2P.
- بعد الإقلاع ادخل إلى `http://192.168.1.20` (وضع AP) وحدّث النظام من **System > Backup / Flash firmware** باستخدام `sysupgrade.bin`.
- عند الترقيات داخل هذه التوزيعة فعّل خيار الاحتفاظ بالإعدادات.

## الأوضاع (Alameer Tools > Quick Setup)

- **Access Point**: دمج المنافذ الخمسة في `br-lan` بعنوان 192.168.1.20 مع تعطيل DHCP.
- **PPPoE Dial-up**: إنترنت عبر منفذ `wan` مع NAT وتسريع التوجيه، وخادم DHCP على `lan1` - `lan4` (عنوان الراوتر 192.168.1.1).
- **WDS Bridge**: عميل لاسلكي (`alameer_sta`، `wds=1`) يمرر الشبكة كاملة إلى `br-lan`.
- **MESH**: 802.11s مع batman-adv، وواجهة `bat0` مربوطة بـ `br-lan`.
- شبكات الضيوف ومحلل الطيف وتوسيع القنوات ومراقب الطاقة ومكافحة الحلقات موجودة في نفس القائمة.

## سياسة المنفذ 53 (DNS)

- خادم dnsmasq مضبوط على `port=0` فلا يستمع على المنفذ 53 أبداً.
- قاعدة جدار ناري تُسقط حزم 53 (TCP و UDP) القادمة من WAN.
- في وضع AP لا يعمل DHCP أيضاً. في وضع PPPoE يُرسل DHCP خوادم DNS عامة مباشرة للعملاء (1.1.1.1 و 8.8.8.8).

## ملاحظات تقنية

- **تسريع الحزم:** الافتراضي هو `flow_offloading` البرمجي. التسريع العتادي يعتمد على دعم النواة لمسار المعالج، ولا يُفعَّل تلقائياً لتفادي فشل الجدار الناري.
- **Mesh و WDS:** يجب أن تتطابق القناة بين العقد. بعد التشغيل تحقق عبر `batctl if` و `iw dev`.
- **النطاق ZZ وقوة البث:** رفع القوة أو فتح قنوات غير مسموحة قد يخالف قوانين بلدك، والمسؤولية القانونية عليك.
- **السجلات:** `logread`، و`/tmp/alameer-loopguard.log`، و`/tmp/alameer-mode.log`.

## تحذير

المشروع لم يُختبر بعد على الجهاز الفعلي. اختبر أولاً على جهاز واحد، واحتفظ بنسخة من الفلاش الأصلي.
