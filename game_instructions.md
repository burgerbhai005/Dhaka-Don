# শেষ প্রহর: ঢাকা — আপডেট ও পরীক্ষা নির্দেশিকা

## ফাইল / কন্ট্রোল

`zombie-bangla.html`-ই সম্পূর্ণ গেম ডেলিভারি: Three.js r128 ও গেম কোড inline; বাইরের image, audio library, script, font বা stylesheet link দরকার নেই। ElevenLabs অডিও যোগ করা হয়নি। `#menu`, `h1`, `#story`, `#go`, `#reset`, `#poster`, `#c`, `#map`, `#h20` এবং শুরু-স্ক্রিনের কাঠামো অক্ষত। মোবাইলে landscape orientation ব্যবহার করুন: বাম touch-drag হাঁটা, ডান drag aim, দৃশ্যমান action buttons-এ fire/vehicle। PC-তে WASD, mouse, Shift, E, Q এবং ইন-গেম key prompt অনুসরণ করুন।

## সারভাইভাল

- বাইরে বৃষ্টি/ঝড়ে ভেজা বাড়ে; আশ্রয় বা শুষ্ক আবহাওয়ায় শুকায়। দীর্ঘ ভেজায় ঠান্ডা, stamina drain ও চলাচলের গতি-দণ্ড বাড়ে। ক্ষুধা/পানিশূন্যতাও চলাচল ও stamina-তে প্রভাব ফেলে; দুর্বল অবস্থায় recoil বাড়ে। HUD-তে wet/cold দেখা যায়।
- `J` ব্যাগের ওষুধ/ব্যান্ডেজ ব্যবহার করে HP বাড়ায়, ভেজা/ঠান্ডা কিছুটা কমায়। প্রতি ব্যবহারের পর ১২ সেকেন্ড cooldown; cooldown HUD-তে দেখায়। ব্যাগে ওষুধ না থাকলে action ব্যর্থতার বার্তা দেয়। বিদ্যমান `Mitu` squad healing এবং বাড়ির bed-এ নিরাপদ ঘুমের মাধ্যমে healing/day advance রয়েছে।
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

পূর্ববর্তী পর্যায়ে কিছু অতিরিক্ত build/lint/assertion চালানোর কথা লেখা ছিল; এই checkout-এ সেগুলোর ফল পুনরায় যাচাই করা হয়নি। এই turn-এ সব inline script `node --check` এবং `git diff --check` চালানো হয়েছে। এগুলো browser gameplay test-এর বিকল্প নয়। হাতে পরীক্ষা এখনও দরকার: corrupt/partial save ও reset, বৃষ্টি-ঠান্ডা-ওষুধ cooldown, চার ধরনের গাড়ির braking/damage, district map bounds/zombie density, bank alarm ও squad cover/healing, এবং মোবাইল landscape touch/FPS দীর্ঘ session।

## এই পরিবর্তনের অবস্থা (২০২৬-১২-২০)

- Ground-floor `inside(i)` generation-এ দূরবর্তী interiors lazy; player কাছে গেলে তৈরি হয় এবং interior rects distance অনুযায়ী collision-এ যুক্ত/বাদ হয়। `B[0]`-এর ঘর আগে থেকেই তৈরি থাকে। Ground-floor home furnishings-এর বর্তমান `FIT.home` এখনও সীমিত—carpet, curtains, ceiling fan/light, sink/mirror, pots ও সব requested room dressing সম্পূর্ণ নয়। `sp-19` furniture move/rotate save বজায় আছে; furniture collision-এর পূর্ণ synchronization এখনো নিশ্চিত নয়।
- Towers-এর বিদ্যমান `sp-21` flow-তে floor-ভিত্তিক দরজা, persisted hits/break state, loot categories, close-range loot visibility এবং first entry zombie spawn যোগ হয়েছে। অন্যান্য building-এর জন্য experimental upper-floor layer `sp-23` যোগ হয়েছে: building category অনুযায়ী room props, door damage, loot, first-entry zombies, stair interaction এবং nearby lazy floor generation। `sp-23` reset cleanup key-তে অন্তর্ভুক্ত।
- `__dhakaInteriorDebug.state()`, `.enter(i,f)` এবং `.exit()` upper-floor layer inspect/test করতে পারে। এটি বিদ্যমান `window.__dhakaDebug` API-কে replace করে না।
- সতর্কতা: upper-floor layer-এর geometry/collision/exit path বাস্তব browser-এ এখনো playtest করা হয়নি; বিশেষ করে building-name category mapping, stair positioning, multi-floor transition, collision clipping, door gun-hit detection এবং reset/save round-trip যাচাই বাকি। `sp-23` reset cleanup-এ যুক্ত, কিন্তু malformed/partial save recovery integration আলাদাভাবে browser-এ নিশ্চিত করতে হবে।

## এই turn-এর validation সীমা

সব inline script ব্লক আলাদা করে `node --check`-এ parse হয়েছে (৩১টি script, ০ syntax error); `git diff --check`-ও চালানো হয়েছে। এগুলো শুধু syntax/whitespace validation। Browser gameplay, rendering/FPS, save reload, interaction paths, mobile touch এবং `npm run build` চালানো বা যাচাই করা হয়নি। উপরের অসম্পূর্ণ বিষয়গুলোকে done বলে ধরা যাবে না।

## সর্বশেষ পোলিশ (২০২৬-১২-২০)

- `B[0]`-এর `FIT.home`-এ বিদ্যমান বিছানা/চাদর/বালিশ, টেবিল-চেয়ার, শেলফ/আলমারি, ছবি এবং fan/light-এর সঙ্গে রান্নাঘরের টাইলস, sink, stove/pots, house plant ও wall frame যোগ/সামঞ্জস্য করা হয়েছে। ষোড়শ furniture (`sp-16`) কক্ষগুলোতে carpet, sofa/coffee table, curtains, fridge, bookshelf, kitchen props ও bathroom basin/mirror/tub/toilet আছে। `VOICE_DATA` ও ডায়ালগ পরিবর্তন করা হয়নি।
- `sp-16` movable furniture-এর world-space bounding rectangle এখন furniture transform বদলালে পুনর্গণনা হয়; তাৎক্ষণিক movement ও save/load startup-এ collision list sync হয়। ছোট décor/curtains/rug-কে blocker করা হয় না। Collision bounds floor bounding-box থেকে AABB হিসেবে আনুমানিক; অতএব ঘোরানো আসবাবের corner-এ সামান্য বেশি collision হতে পারে।
- Save/reset chain-এ `sp-23` validation যোগ হয়েছে; malformed door/hit/loot maps বাদ যায়, base save অনুপস্থিত/অবৈধ হলে run key-গুলো পরিষ্কার হয়। `window.__dhakaInteriorDebug.check()` floor-save validity ও furniture collision count দেখায়।
- আগের `__dhakaInteriorDebug` এবং `__dhakaDebug` methods অপরিবর্তিত রাখা হয়েছে; অতিরিক্ত helper দিয়ে debug object replace করা হয়নি।

### যাচাইয়ের রিপোর্ট

এই turn-এ `zombie-bangla.html`-এর সব ৩২টি inline script block আলাদাভাবে `node --check`-এ parse হয়েছে; ০ syntax failure। `git diff --check`-ও চালানো হয়েছে। Browser/Three.js runtime, save-reload, reset, multi-floor movement, touch controls ও FPS device-এ পরীক্ষা করা হয়নি। বিশেষ করে interior upper-floor gameplay এবং bounding-box collision বাস্তব handset/desktop browser-এ hands-on test এখনও প্রয়োজন; parse check-কে gameplay pass হিসেবে ধরা যাবে না।

## কনটেক্সট অ্যাকশন হিন্ট (সর্বশেষ UI/UX আপডেট)

- স্থায়ী `.kbar` keyboard legend CSS দিয়ে সম্পূর্ণ hide করা হয়েছে; এটি layout space নেয় না। Controls/keyboard bindings অপরিবর্তিত।
- Gameplay-এ কেবল কাছের কাজটি সম্ভব হলে মাঝামাঝি ক্রসহেয়ারের একটু নিচে ছোট glass pill আসে: desktop-এ `E/Q/C/U/G` badge এবং সংক্ষিপ্ত বাংলা নির্দেশ; গাড়ি, loot/action, NPC, নিজের বাড়ি ও garage context অগ্রাধিকার পায়। কোনো উপলভ্য কাজ না থাকলে pill থাকে না।
- Touch/coarse pointer বা মোবাইল control mode-এ key-letter badge লুকিয়ে শুধু ছোট action label দেখায়। ফোন/ব্যাগ/sheet বা menu দৃশ্যমান থাকলে hint লুকানো থাকে। Glass background-এ `rgba(15,23,42,.42)` এবং `backdrop-filter: blur(12px)` ও webkit fallback আছে।
- `window.__dhakaNearNPC` কেবল existing proximity detector-এর read-only alias; NPC/dialogue data বা `VOICE_DATA` পরিবর্তন হয়নি।

যাচাই: inline script parse ও `git diff --check` করা হয়েছে। বাস্তব desktop/mobile browser-এ overlap, touch-mode detection ও context proximity hands-on পরীক্ষা এখনও দরকার।

## খাবার, বাজার ও রান্না

- গ্রামের বাজারের পাশে আলাদা **ফল ও সবজির দোকান** আছে। কাছে গিয়ে `Q` চাপলে ফল, কাঁচা সবজি, চাল, আটা, মসলা, বিশুদ্ধ পানি, মাছ ও চা-পাতা কেনা যায়। কেনার আগে হাতে থাকা টাকা ও ব্যাগের capacity যাচাই হয়; কেনা জিনিস সরাসরি ব্যাগে ঢোকে।
- শহরের রেস্তোরাঁর ভাত-মাছ ও লাচ্ছির কেনাকাটাও টাকা কেটে সরাসরি ব্যাগে যোগ হয় (টাকা কম বা ব্যাগ ভরা থাকলে কেনা হয় না)।
- `B` ব্যাগ খুলে কাঁচা সবজি/ফল/মাছ সরাসরি খাওয়া যায়—ক্ষুধা অল্প বাড়ে, health বৃদ্ধি খুব সামান্য। চাল/আটা/মসলা/চা-পাতা উপকরণ; ব্যাগ থেকেই এগুলো ব্যবহার করলে খরচ হয় না, বরং রান্নাঘরে নিতে বলে।
- নিজের বাড়ির রান্নাঘরের কাছে `Q` দিলে recipe sheet খোলে। চাল+মাছ+মসলা দিয়ে ভাত-মাছ, চাল+সবজি+মসলা দিয়ে খিচুড়ি, সবজি+মসলা+পানি দিয়ে স্যুপ, আটা+মসলা দিয়ে রুটি, চা-পাতা+পানি দিয়ে চা, অথবা বিশুদ্ধ পানি ফুটানো যায়। শুরুতে ingredient ব্যাগ থেকে কেটে নেওয়া হয়; ছোট timer/progress দেখায়; শেষ হলে প্রস্তুত খাবার ব্যাগে যায়।
- রান্না করা খাবার ক্ষুধার পাশাপাশি health বাড়ায় এবং অল্প সময় ধীর health recovery দেয়। গরম স্যুপ/চা/ফুটানো পানি পানির বার, উষ্ণতা ও ক্লান্তিতে প্রভাব ফেলে। HUD-তে নতুন খাদ্য-উপকরণের count দেখায়; ব্যাগে item count ও ব্যবহার-পরবর্তী প্রভাবের feedback আছে।
- খাদ্য ও cooking-heal state `sp-loot`-এর bag/taken data-র সঙ্গে সেভ হয়; নতুন item slot যোগ হলেও পুরনো ছোট bag save নিরাপদে প্রসারিত হয়। Reset-এ run save cluster পরিষ্কার হয় এবং চলতি রান্না বাতিল হয়।

যাচাই: ৩৪টি inline script block-এ `node --check` এবং `git diff --check` সফল। Browser playtest—দোকানে কেনা, ব্যাগ capacity, ingredient consumption, recipe timer, meal effect ও reload/reset persistence—এখনো হাতে চালানো হয়নি; syntax validation gameplay pass নয়।

## ব্যাকগ্রাউন্ড মিউজিক সুইচ

- গেমে ছোট `♫` বোতাম বা বিদ্যমান music বোতাম (`#mus`) দিয়ে background music চালু/বন্ধ করা যায়। `♫` প্যানেলে আলাদা mute/toggle, ০–১০০% music-only volume slider এবং mood/track selector আছে। সেটিংস `sp-set`-এ থাকে; কণ্ঠ/ডায়ালগের আগের voice mute ও volume নিয়ন্ত্রণ আলাদা, সেগুলো অপরিবর্তিত। কিবোর্ডের `M`-ও আগের মতো music toggle করে।
- `অটো মুড` চালু থাকলে গেমের বিদ্যমান পরিবেশ-নির্ভর সুর বদলায়; নির্দিষ্ট built-in track বেছে নিলে সেটি mood auto-switch বন্ধ রেখে বাজে। রেডিও থেকে লোকাল গান যোগ করা থাকলে selector-এ সেগুলিও দেখা যায়।
- কোনো network/audio asset দরকার নেই: default-এ inline Web Audio procedural track চলে। AudioContext/decoder/লোকাল track অনুপস্থিত বা ব্যর্থ হলে সিস্টেম নীরব থাকে; gameplay error দেখায় না।
- Console helper: `window.__dhakaMusicDebug.state()`, `.toggle(true|false)`, `.setVolume(0..1)`, `.selectTrack('auto'|'st:0'|'file:0')`।

যাচাই: ৩৫টি inline script block-এ `node --check` সফল, `git diff --check` সফল। Browser-এ audio gesture policy, volume separation, uploaded local track, preference reload এবং mobile popover layout এখনও hands-on পরীক্ষা করা হয়নি।

## Environment visual update এবং গেম অ্যাডমিন কনফিগ ও smoke test

Environment pass-এ ১১×১০ building footprint-এ grass/tree instance filter যোগ হয়েছে; primary loot type-গুলো cube ছাড়াও cylinder silhouettes পায়। Rain এখন ৩০০টি হালকা তির্যক line streak-এ চলে, আর পৃথক ১৫০-dot snow particle mode (`তুষার`) যোগ হয়েছে। Home interior-এ living seating/TV/rug, bedside wardrobe/lamp ও ceiling fan/light যোগ হয়েছে; বিদ্যমান room layout/furniture/save logic সরানো হয়নি। Weather mode দেখতে console-এ একবারে একটি মান দিন: `__dhakaDebug.weather('তুষার')`, `__dhakaDebug.weather('বৃষ্টি')`, `__dhakaDebug.weather('পরিষ্কার')` বা `__dhakaDebug.weather('কুয়াশা')`।

গুরুত্বপূর্ণ সীমা: এসব পরিবর্তন code-level; বাস্তব browser rendering, collisions, stair navigation, দোকান-দোকান visual walk-through ও Android FPS hands-on যাচাই করা হয়নি। Shop catalog আগের category-specific `FIT` layout-এই রয়ে গেছে; সব দোকানের bespoke stock complete নয়। Full building floor/stair geometry rewrite করা হয়নি—current tower stairs interaction এখনও teleport-style transition। এগুলো acceptance complete বলে দাবি করা হচ্ছে না।

Controls: `H` হর্নের জন্য অক্ষত; `J` ব্যাগের ওষুধ/cooldown ব্যবহার করে।

Smoke checklist: বাড়ির living/bedroom এ হাঁটা ও furniture clip দেখুন; দোকান/বহুতল enter/exit ও stairs transition দেখুন; building-এর ভিতরে grass/tree এবং furniture-এর ওপর loot নেই যাচাই করুন; rain slanted, snow round, clear no particles পরীক্ষা করুন; pickup icon/quantity ও loot count দেখুন; game-admin mission/audio, `VOICE_DATA`, `sp-*` save/reload আর dialogue duck smoke test করুন।

`game-admin.html` আলাদা admin পৃষ্ঠা; এটি গেমে embed করা হয়নি। একই browser/profile-এ save করলে `dhaka_game_admin_v1` config গেমে পড়ে। mission ID `m1`–`m6` দিয়ে ক্রম, title ও গান (`st:2`, built-in track name বা HTTPS audio URL) নির্ধারিত হয়; progress-এর `sp-mi` ordinal key অপরিবর্তিত। ফাঁকা/অবৈধ JSON, অচেনা track বা audio ব্যর্থ হলে নীরবে default music/config-এ fallback হয়। Pasted fallback: `window.__dhakaAdminConfig.setFallbackJSON(jsonText)`; বিকল্প `sessionStorage` key `dhaka_game_admin_fallback`; মুছতে `.clearFallback()`। এটি browser-local convenience, authentication/security নয়; DevTools দিয়ে বদলানো যায়।

`mission-audio-admin.html` আলাদা ১০-slot প্যানেল; `dhaka_mission_audio_v1`-এ HTTPS URL বা লোকাল অডিও data সংরক্ষণ করে। Export/Import JSON-এও একই দশটি slot থাকে। বর্তমান campaign-এ চলমান mission number অনুযায়ী ১–৬ slot ব্যবহৃত হয়; ৭–১০ slot ভবিষ্যৎ/অতিরিক্ত mission-এর জন্য রাখা। অডিও ব্যর্থ হলে playlist/user music fallback হয়।

সংক্ষিপ্ত smoke test:
1. `m1`/`m2` order এবং `st:2` music save/reload করুন; mission transition-এ objective/gান বদল ও dialogue duck যাচাই করুন।
2. `lootMult` ০, ০.৫, ২ দিয়ে নতুন run: loot বন্ধ/কম-সম্ভাব্য/বেশি যাচাই করুন।
3. `medCd=3` দিয়ে ওষুধ ব্যবহার করে cooldown যাচাই করুন।
4. `hintMode=off`-এ context pill লুকানো, `context`-এ কাছে action থাকলে দেখানো যাচাই করুন।
5. `sp-*` save/reload করুন; progress অক্ষত এবং blank/invalid JSON বা dead audio URL-এ console error/dialogue disruption নেই নিশ্চিত করুন।

## রেডিও প্লেলিস্ট ও ডায়ালগ ডাকে মিউজিক

`♫` প্যানেলটি এখন mini-radio/playlist রূপে: এখনকার track name, play/pause, আগের/পরের track, dropdown playlist, volume slider, mute এবং **কথা/ডায়ালগে মিউজিক কমাও** switch আছে। বাংলাদেশি লোক/শহুরে mood-এ তৈরি inline original procedural tunes (“ভোরের সুর”, “ঢাকা রক”, “নদীর গান”, “বাজারের সুর” প্রভৃতি) ও আগে ফোনের রেডিওতে যোগ করা local audio একই playlist-এ দেখা যায়। এগুলো কোনো copyrighted commercial song-এর stream নয়; external streaming/network dependency নেই।

Music `sp-set`-এ mute/volume/track/duck preference সংরক্ষণ করে। Fixed playlist track mission/location transition-এ চলতে থাকে; Auto mode-এ দৃশ্য/মুড অনুযায়ী built-in tune বদলায়। সংলাপ/subtitle speech শুরু হলে duck option on থাকলে music দ্রুত প্রায় ২৪% level-এ নেমে পরে ধীরে স্বাভাবিক হয়; dialogue volume নিজস্ব setting-এ থাকে। Local song অনুপস্থিত/decoder ব্যর্থ হলে তা silently skip করে offline built-in track চালু থাকে।

শেষ পরিবর্তনের যাচাই: ৩৫টি inline script block-এ `node --check`, `git diff --check` সফল। WebAudio playback/duck fade এবং mission transition বাস্তব browser-এ পরীক্ষা করা হয়নি।
