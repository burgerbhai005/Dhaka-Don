# গেম নির্দেশনা

## বাজার, নদী-খাল ও আর্মি ক্যাম্প মানচিত্র আপডেট

- মিনিম্যাপে সেনা ক্যাম্পের অলিভ/সবুজ সীমানা ও ভেতরের নিরাপদ বলয় দেখানো হয়।
- দক্ষিণের `z=-110, -175, -235` অবস্থানে তিনটি খাল এবং প্রতিটি খালের সেতু চিহ্নিত থাকে। বাজার (`MX=-155, MZ=-32`) আলাদা ব্লক হিসেবে দেখা যায়।
- কাঁচাবাজার, মুদি দোকান, সবজি/ফলের আড়তের ভেতরে তাক, কাউন্টার ও ঝুড়ি যোগ করা হয়েছে; নতুন স্থাপনাগুলোর AABB collision `rects`-এ নথিভুক্ত। বাজারের কাছে পায়ে হেঁটে `Q`/ইন্টারঅ্যাক্ট ব্যবহার করলে তাকের বিবরণ পাওয়া যায়।
- ক্যাম্পের নিরাপদ বলয় আপডেটের সময় পূর্ব গেট করিডর (`|dz| < 8`, `dx > 0`) আলাদা করে পরীক্ষা হয়; প্রতি জম্বির normalized direction আগেই গণনা করা হয়, যাতে কেন্দ্রের অবস্থায় ভাগ/রেফারেন্স বাগ না হয়।

## পরীক্ষা/সীমাবদ্ধতা

- `node --check` দিয়ে সব inline script-এর syntax এবং `npm run build`/`git diff --check` যাচাই করা হয়েছে।
- বাস্তব ব্রাউজারে landscape touch, minimap-এর পূর্ণ-স্কেল দৃশ্য, নতুন বাজারের collision feel, এবং localStorage-সহ দীর্ঘ gameplay session হাতে চালিয়ে যাচাই করা হয়নি। Three.js r128 ও Google Font-এর CDN লোডিংয়ের জন্য ইন্টারনেট সংযোগ দরকার।

## ৬-মিশনের গল্পদৃশ্য ও জরুরি সংলাপ

- মিশন `mi=0..5`-এ প্রবেশ করলে প্রত্যেকটির জন্য আলাদা ছোট বাংলা গল্পদৃশ্য, বক্তার নাম/ব্যাজ ও emoji পোর্ট্রেট দেখায়। হাসপাতালে সর্দার জম্বি কাছে এলে একবার জরুরি দৃশ্য চালু হয়।
- পরের লাইন/দৃশ্য বোতাম, দৃশ্যের সংলাপ অংশে ট্যাপ/ক্লিক, অথবা PC-তে `Enter`/`Space`/`→` ব্যবহার করে এগোনো যায়; `এখন এড়িয়ে যাও` বা `Esc` দিয়ে এড়ানো যায়। দৃশ্য চলাকালে গেমের update থামে, যাতে মিশন/HP পিছলে না যায়।
- দৃশ্যের বাংলা লাইন আগের `say()`/`talk()` সাবটাইটেল ও speech path-এ পাঠানো হয়। বিদ্যমান `scene()`-এর এন্ডিং দৃশ্য ও save key অপরিবর্তিত।

### পরীক্ষা সীমা

- নতুন overlay-এর inline script syntax এবং Vite build যাচাই করতে হবে/করা হয়েছে; বাস্তব ফোনে landscape touch, বিভিন্ন voice settings-এ speech overlap, এবং সব ছয় মিশনের সম্পূর্ণ play-through হাতে চালিয়ে যাচাই করা হয়নি।

## ১৫তম–১৬তম IIFE মার্জ যাচাই

- এই checkout-এ `zombie-bangla.html` নামে ফাইল নেই; গেমের HTML হলো `index.html`। নতুন বাজার/মানচিত্র/সীমানা IIFEটি `index.html`-এর ১৫তম script-এর পরের (১৬তম `<script>` ব্লক), `</body>`-এর আগে আছে। আগের script/const function সরানো বা প্রতিস্থাপন করা হয়নি।
- ১৫তম ক্যাম্প আপডেটের `nx`/`nz` স্থানীয় `const`-গুলো তার নিজস্ব IIFE-তে; ১৬তম ব্লকের `nx`/`nz`-ও আলাদা IIFE-র local। global lexical collision নেই। দুই boundary একই ক্যাম্প কেন্দ্র/inner radius মেনে চলে: আগেরটি জম্বিকে 41.8 এককে ঠেলে দেয়, তাই পরেরটির `d < 41` পরীক্ষা দ্বিতীয়বার সংঘর্ষ ঘটায় না; পূর্ব গেট করিডর দুটিতেই খোলা।
- দোকানের তাক/কাউন্টার/ঝুড়ির AABB `rects`-এ যুক্ত; `update` wrapper আগের wrapper চালিয়ে তারপর নিরাপদ সীমানা পরীক্ষা করে। `draw` wrapper আগের minimap draw-এর পরে ক্যাম্প, খাল/সেতু ও বাজার overlay করে। `job` wrapper আগের `job()`-এর ফল থাকলে সেটি অক্ষুণ্ণ রেখে, නැති হলে বাজার-তাকের interaction দেয়।
- Syntax/build/diff-check automation-এ যাচাই করা হয়েছে। Touch interaction, minimap-এর দৃশ্যমান মাপ/লেবেল, collision feel এবং দীর্ঘ gameplay হাতে পরীক্ষা করা হয়নি।
- মূল `sp-mi`, `sp-save`, `sp-loot`, `sp-yard`, `sp-cash`, `sp-new`, `sp-set` key-গুলো আগের ব্লকেই আছে; এই extension শুধু `sp-world` ডিফল্ট ও ঐচ্ছিক `sp-audio` প্যাক key ব্যবহার করে।

## নতুন অঞ্চল, গল্পদৃশ্য ও ভবিষ্যৎ অডিও স্লট

- নতুন আলাদা IIFE `index.html`-এর ১৬তম ব্লকের পরে এবং `</body>`-এর আগে যোগ হয়েছে (এই রিপোজিটরিতে `zombie-bangla.html` নেই)। পুরান ঢাকার ছাদ-ঘেঁষা সরু গলি, সিলেটের চা-টিলা/সারি, কক্সবাজারের বালু/সমুদ্র/তালগাছ—সবই Three.js-এর নিজস্ব জ্যামিতি; স্থাপনার AABB `rects` collision-এ যুক্ত। HUD ও minimap-এ তিন অঞ্চলের নাম/রঙ দেখায়।
- আগের ছয়টি মিশন-শুরুর সংলাপ বজায় আছে; পরবর্তী মিশনে যাওয়ার সময় আগের মিশনের ছোট completion dialogue দেখায়। Click/tap, পরের লাইন, skip ও PC Enter/Space/Right Arrow/Esc কাজ করার জন্য dialog layer আছে। ফোন/ব্যাগ/শিট খোলা থাকলে update/cutscene trigger থামে। `scene()`-এর ending text-ও click-to-advance dialog-এ দেখায়।
- `sp-world` নতুন আলাদা localStorage key, default `{version:1, unlocked:{old:1,tea:1,sea:1}, audioStatus:'প্যাক নেই'}`; পুরোনো save key বদলায় না। ভবিষ্যৎ audio pack-এর base64 data URL `sp-audio` JSON-এ key অনুযায়ী রাখা যাবে; `window.DhakaDonAudio.play(key)` ও `.statusText()` হুক দেয়। এখন কোনো ফাইল/বাইরের অডিও নেই।
- নতুন zone fauna ছোট locally-built mesh দিয়ে তৈরি, দূরে থাকলে render/animation বন্ধ। Low/medium graphics-এ conservative pixel-ratio cap আছে; existing shadow/gfx controls বজায় থাকে।

### পরীক্ষা ও সীমাবদ্ধতা

- সব inline script একত্রে `node --check`, Vite production build ও `git diff --check` চালিয়ে নিশ্চিত করতে হবে। বাস্তব ডিভাইসে mobile FPS, touch/landscape, cutscene pacing, নতুন zone collision feel, দীর্ঘ gameplay/save migration এবং ElevenLabs base64 audio playback হাতে যাচাই করা হয়নি।

## নিজের বাড়ি, স্টোরেজ ও ব্যারিকেড হাট

- নতুন আলাদা IIFE বাড়ির ভেতর দুই বসার অংশ, বারান্দা, রান্নাঘর, খাবার ঘর ও বাথরুমের দৃশ্য/পার্টিশন যোগ করে। পুরোনো আসবাব শুরুতে কাঠের/জীর্ণ; তিন ধাপে টাকা দিয়ে আপগ্রেড করা যায়। দরজা/জানালা কন্ট্রোল প্যানেল থেকে খোলা/বন্ধ হয়, বন্ধ অবস্থায় `rects`-এ collider থাকে; আলো ও ফ্যানের সুইচও একই প্যানেলে।
- উঠানের পাশে আলমারি/বাক্সে কাঠ, খেলনা, ব্যাট, দা ও কুড়ালের জন্য storage UI আছে। নতুন গেমে `wi=4` দিয়ে হাত খালি রাখা হয়; দা/পিস্তল পাওয়ার আগ পর্যন্ত `shoot` wrapper গুলি/আঘাত ঠেকায়। আগের অস্ত্র/save key রাখা হয়েছে।
- পাশের হাটে ব্যারিকেড, পাঁচ ধরনের দোকান, পণ্য তালিকা/বর্ণনা ও দরদামের UI আছে। লুঙ্গি/শাড়ি-ধাঁচের পোশাক ও হাতে লাঠি/ব্লেডসহ স্থানীয় NPC আছে; দুজনের কাছে দূরপাল্লার অস্ত্র দৃশ্যমান। গ্রামের দিকে খেলোয়াড় থেকে দূরের সাধারণ জম্বি কমানো হয়।
- নতুন আলাদা `sp-home` key-তে default house inventory, doors, light/fan ও furniture upgrade state থাকে। পূর্বের `sp-mi`, `sp-save`, `sp-loot`, `sp-yard`, `sp-cash`, `sp-new`, `sp-set`, `sp-world`/`sp-audio` key সরাসরি বদলানো হয়নি।
- আগের cutscene, তিন নতুন অঞ্চল, minimap, fauna/performance ও base64 audio slot আগের extension-এ থাকে। `say` একটি top-level `const`; তাই তাকে reassign না করে তার subtitle path-এ নতুন সংলাপ পাঠানো হয়।

### পরীক্ষা সীমা

- Inline script syntax, production build ও diff whitespace automation যাচাই করা হয়েছে। বাড়ির collision/দরজা toggle, market UI flow, নতুন player starting weapon flow, mobile touch/FPS, NPC render/load ও দীর্ঘ save/play session হাতে পরীক্ষা করা হয়নি। ElevenLabs ZIP/base64 pack নেই বলে বাস্তব অডিও playback-ও যাচাই করা হয়নি।

## ২৩তম ব্লক: খালি হাত, নিরাপদ উঠান ও আসবাব সরানো

- `index.html` (এই repo-তে `zombie-bangla.html` নামে ফাইল নেই)-এর শেষে নতুন IIFE যোগ: শুরু/`start()`-ভিত্তিক respawn-এ `window.HELD=null`, `window.drawn=null`, `wi=4`; নতুন গেমে গুলি ০। আগের অস্ত্র/সেভ থাকলেও হাতে নিজে থেকে ওঠে না। বাড়ির স্টোরেজ কার্ডে ব্যাট/দা/কুড়াল ও কেনা পিস্তল তুললে held model/weapon state সক্রিয় হয়।
- উঠান `HX±17`, `HZ-17..+29`-এ জম্বি ঢুকলে নিকটতম সীমানার বাইরে ঠেলে দেয়; খেলোয়াড় উঠানে থাকলে কাছের boundary zombies-এর গতি আটকে যায়। পুরোনো বাড়ির lock state (`sp-home`) অনুযায়ী সদর দরজা/জানালার collider `rects`-এ নিশ্চিত হয়; আগের সুইচ UI ও আলো/ফ্যান/আপগ্রেড আচরণ অক্ষত।
- আলাদা হালকা stool/plant/crate `T`-এ ধরা/রাখা, `Y`-এ ১৫° ঘোরানো, `[`/`]`-এ দূরত্ব বদল, `X`-এ বাতিল; touch-এ অনুরূপ বোতাম। চলমান আসবাবের AABB `rects` থেকে সরিয়ে/ফেরত দিয়ে সংঘর্ষ যাচাই হয়। বাড়ির সীমানা ও অবস্থান minimap-এ দেখানো হয়। অবস্থান `sp-23`-তে, পুরোনো `sp-*` key অক্ষত।
- `say` পুরোনো top-level `const`; তাকে reassign না করে একই subtitle ফাংশনে feedback পাঠানো হয়। `card`, `job`, `update`, `draw`, `shoot`, `start` wrapper আগের আচরণ সংরক্ষণ করে।

### পরীক্ষা সীমা

- সব ২০টি inline script একত্রে Node syntax check, Vite build এবং `git diff --check` দিয়ে পরীক্ষা করা হয়েছে। আসল ফোনে FPS/touch, দরজা-লক AI, collision, আসবাব move/drop, audio এবং দীর্ঘ play/save session হাতে পরীক্ষা বাকি।
