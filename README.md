# Saudi Free X

![Saudi Free X](docs/screenshot.png)

**[العربي](#بالعربي) · [English](#english)**

---

## بالعربي

إضافة لمتصفح Chrome و Edge بتخفي التغريدات والريبلايز على X (تويتر) **حسب بلد الحساب**، باستخدام المعلومة اللي X نفسه بيعرضها في صفحة "About this account" تحت **Account based in**، مش حسب الكلام اللي في التغريدة.

### المميزات
- تختار الدول أو المناطق اللي عايز تخفيها، زي `Saudi Arabia` أو `West Asia`، بالإنجليزي زي ما X بيكتبها.
- التغريدة المخفية تبقى شريط صغير تدوس عليه لو عايز تشوفها، أو تختفي خالص.
- وضع صارم اختياري: التغريدة تفضل مخفية لحد ما يتعرف بلد صاحبها.
- فلتر إضافي اختياري بالكلمات، وتقدر تضيف كلماتك.
- كل حساب بيتفحص مرة واحدة، والنتيجة بتتحفظ لحد 30 يوم، والفحص ماشي على مهله عشان X ما يوقفوش.
- مفيش سيرفر ولا تتبّع، والطلبات بتروح لـ x.com بس.

### التسطيب
1. نزّل المشروع: من زرار **Code** الأخضر فوق اختار **Download ZIP**، وبعدين فك الضغط.
2. افتح `chrome://extensions` في Chrome، أو `edge://extensions` في Edge.
3. شغّل **Developer mode**.
4. دوس **Load unpacked** واختار فولدر **`extension`** اللي جوه المشروع.
5. افتح x.com وانت عامل تسجيل دخول، والفلتر هيشتغل لوحده. الإعدادات من أيقونة الإضافة.

> الإعدادات اللي بتيجي مع الإضافة بتخفي `Saudi Arabia` و `West Asia`. تقدر تغيّرهم من أيقونة الإضافة.

### حاجات لازم تعرفها
- الحسابات اللي X مش بيظهر بلدها (مثلاً بسبب VPN) مش هتتعرف بالموقع، وفلتر الكلمات ممكن يساعد معاها.
- الإضافة بتستعمل API داخلي في X مش رسمي، وX ممكن يغيّره في أي وقت.
- لما تنزّل نسخة جديدة، امسح القديمة وسطّب الجديدة بنفس الطريقة.

---

## English

A Chrome / Edge extension that hides posts and replies on X (Twitter) **by the country an account is based in**. It uses the "Account based in" value X itself shows on each profile's "About this account" page, not the text of the post.

### Features
- Pick any countries or regions to hide (for example `Saudi Arabia` or `West Asia`), spelled as X writes them.
- Hidden posts collapse into a small bar you can click to reveal, or disappear completely.
- Optional strict mode: hide each post until its author's country is known.
- Optional extra word filter with your own words.
- Each account is looked up once and cached for up to 30 days. Lookups are paced to stay within X's limits.
- No server and no tracking. Requests go to x.com only.

### Install
1. Download this project: **Code → Download ZIP**, then unzip it.
2. Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the **`extension`** folder inside the project.
5. Open x.com while signed in. Settings are in the extension's toolbar popup.

> By default the extension hides `Saudi Arabia` and `West Asia`. Change this in the popup.

### Notes
- Accounts X shows no country for (for example, some VPN users) can't be detected by location. The word filter can help with those.
- This extension relies on X's private web API, which X can change at any time.
- Not affiliated with or endorsed by X Corp.

### Privacy
See [docs/privacy.html](docs/privacy.html). In short: nothing is collected or sent anywhere except x.com, and settings stay in your browser.

### License
[MIT](LICENSE)
