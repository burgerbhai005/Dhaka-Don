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
