# Dhaka Don — গেম নির্দেশিকা

## নিয়ন্ত্রণ ও গেমপ্লে

- গেমে প্রবেশের পর শুরু/respawn-এ হাত খালি থাকে; অস্ত্র storage থেকে হাতে নিতে হয়। দরজা-জানালা বন্ধ করে ঘর সুরক্ষিত রাখুন।
- নিজের yard-এ zombie spawn হয় না; বাড়ি ও ঘরের আসবাব, আলো/ফ্যান, কাঠ, barricade এবং marketplace-এর খাবার, অস্ত্র, মালপত্র ও দরদাম ব্যবস্থাগুলি ব্যবহার করুন।
- মোবাইলে landscape orientation সুপারিশ করা হয়। মিনিম্যাপে বাজার, বাড়ি, yard ও marker দেখা যায়; full map-এ একই world-coordinate projection থাকে।
- বিদ্যমান save ও localStorage keys (`sp-mi`, `sp-save`, `sp-loot`, `sp-yard`, `sp-cash`, `sp-new`, `sp-set`, `sp-16`, `sp-18`, `sp-19`, `sp-21`, `sp-22`) অপরিবর্তিত; `gun.visible`-এর legacy getter-ও অপরিবর্তিত।

## Runtime hardening

শেষের isolated IIFE touch/pointer cancel, blur, orientation change ও hidden tab-এ আটকে থাকা input ছেড়ে দেয়; menu/phone/inventory এবং start/respawn-এও input reset করে। Mobile/graphics setting অনুযায়ী সীমাবদ্ধ adaptive pixel ratio ব্যবহার হয়। Reload/pagehide-এ চলমান game-এর বিদ্যমান save path-এ সংরক্ষণের চেষ্টা হয়। Malformed `sp-loot`, `sp-yard`, `sp-cash`, `sp-new`, `sp-16`, `sp-18`, `sp-19` ও `sp-22` value shape অনুযায়ী sanitize হয়।

মূল door/window collision, interior/shop collision ও zombie-exclusion logic পূর্ববর্তী game scripts-এই রয়েছে; এই hardening IIFE সেগুলোর implementation প্রতিস্থাপন করে না।

## যাচাই ও হাতে পরীক্ষা

- Inline JavaScript syntax, নতুন IIFE-তে `no-undef`, `no-redeclare`, `no-const-assign`, production build এবং `git diff --check` চালানো হয়েছে।
- চারটি hands-on gameplay পরীক্ষা এখনো বাকি: **touch/FPS**, **minimap**, **collision/door-lock**, এবং **long gameplay/save**।
