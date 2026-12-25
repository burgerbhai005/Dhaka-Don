# শেষ প্রহর: ঢাকা — আপডেট ও পরীক্ষা নির্দেশিকা

## ফাইল / কন্ট্রোল

`zombie-bangla.html`-ই সম্পূর্ণ গেম ডেলিভারি: Three.js r128 ও গেম কোড inline; বাইরের image, audio library, script, font বা stylesheet link দরকার নেই। ElevenLabs অডিও যোগ করা হয়নি। `#menu`, `h1`, `#story`, `#go`, `#reset`, `#poster`, `#c`, `#map`, `#h20` এবং শুরু-স্ক্রিনের কাঠামো অক্ষত। মোবাইলে landscape orientation ব্যবহার করুন: বাম touch-drag হাঁটা, ডান drag aim, দৃশ্যমান action buttons-এ fire/vehicle। PC-তে WASD, mouse, Shift, E, Q এবং ইন-গেম key prompt অনুসরণ করুন।

## সারভাইভাল

- বাইরে বৃষ্টি/ঝড়ে ভেজা বাড়ে; আশ্রয় বা শুষ্ক আবহাওয়ায় শুকায়। দীর্ঘ ভেজায় ঠান্ডা, stamina drain ও চলাচলের গতি-দণ্ড বাড়ে। ক্ষুধা/পানিশূন্যতাও চলাচল ও stamina-তে প্রভাব ফেলে; দুর্বল অবস্থায় recoil বাড়ে। HUD-তে wet/cold দেখা যায়।
- `H` ব্যাগের ওষুধ/ব্যান্ডেজ ব্যবহার করে HP বাড়ায়, ভেজা/ঠান্ডা কিছুটা কমায়। প্রতি ব্যবহারের পর ১২ সেকেন্ড cooldown; cooldown HUD-তে দেখায়। ব্যাগে ওষুধ না থাকলে action ব্যর্থতার বার্তা দেয়। বিদ্যমান `Mitu` squad healing এবং বাড়ির bed-এ নিরাপদ ঘুমের মাধ্যমে healing/day advance রয়েছে।
- দিন-রাতের বিদ্যমান clock-এর সঙ্গে সূর্যের intensity মসৃণভাবে পরিবর্তিত হয়। ঝড়ের lightning flash আর render-প্রতি background অন্ধকার জমিয়ে দেয় না।

## ম্যাপ, শহর ও প্রতিরোধ

- Full map ও minimap একই district coordinate bands ব্যবহার করে: Dhanmondi, Mohammadpur, Old Dhaka; সেনা ক্যাম্প এবং তিনটি pump marker রয়েছে। Zombie density city-zone নির্ধারণে একই zone helper ব্যবহৃত হয়; yard-এর zombie-free guard (`HX±17`, `HZ-17..+29`) অপরিবর্তিত।
- Existing vehicle physics-এ আকার/ওজন অনুযায়ী acceleration/top-speed scaling এবং weight-sensitive braking যোগ হয়েছে; damage, collision, fuel, repair, pump feedback ও vehicle lights বজায়। ব্যাংক/দোকানের robbery alarm/horde, weapon reload/hit feedback, door/barricade durability এবং squad `Follow/Hold/Cover`-এর existing behavior রক্ষিত।
- Yard guard-এর প্রতি-frame temporary tuple allocation বাদ; marker drawing সীমিত, HUD wet/cold line এক সেকেন্ড অন্তর update হয়, periodic autosave ২০ সেকেন্ডে। বিদ্যমান distance culling ও graphics quality controls বহাল।

## Save, reset ও diagnostics

Legacy save wrapper chain অক্ষত; key নাম `sp-save`, `sp-16`–`sp-22`, `sp-yard`, `sp-cash`, `sp-loot`, `sp-new` এবং `sp-mi` বজায়। Wet/cold/cooldown `sp-22`-এর দোকান data merge করে এবং compatibility-র জন্য `sp-17`-এও লেখা হয়। Start-এ malformed JSON/shape পরিষ্কার হয়; মূল save structural check-এ ব্যর্থ হলে save cluster বাদ দিয়ে fresh start হয়। নতুন-গেম/reset-এ run-state keys পরিষ্কার, কিন্তু `sp-set` graphics/audio preference অক্ষত থাকে। `window.drawn=0`, `HELD=null`, `wi=4`, `gun.visible` getter/render guard অপরিবর্তিত।

Browser console-এ `window.__dhakaDebug` ব্যবহার করা যায়:

- `__dhakaDebug.check()` — DOM IDs, hand state, yard zombie exclusion, marker projection, FPS pixel ratio ও save validity।
- `__dhakaDebug.minimap()` — district/pump marker-এর coordinate bounds।
- `__dhakaDebug.weather('ঝড়')` — আবহাওয়া পরীক্ষার state; গ্রহণযোগ্য মান: পরিষ্কার, বৃষ্টি, ঝড়, কুয়াশা, মেঘলা।
- `__dhakaDebug.heal()` — manual healing feedback যাচাই।
- `__dhakaDebug.saveReload()` — save করে game start/load path চালায়; চলমান session-এ ব্যবহারের আগে সতর্ক থাকুন, কারণ player-কে saved অবস্থায় ফিরিয়ে দেয়।

## যাচাই

Inline scripts আলাদাভাবে `node --check`, নতুন IIFE-তে ESLint `no-undef`/`no-redeclare`/`no-const-assign`, storage/DOM/getter/yard assertions, `npm run build` এবং `git diff --check` চালানো হয়েছে। এগুলো browser gameplay test-এর বিকল্প নয়। হাতে পরীক্ষা এখনও দরকার: corrupt/partial save ও reset, বৃষ্টি-ঠান্ডা-ওষুধ cooldown, চার ধরনের গাড়ির braking/damage, district map bounds/zombie density, bank alarm ও squad cover/healing, এবং মোবাইল landscape touch/FPS দীর্ঘ session।
