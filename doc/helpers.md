# کاتالوگ helperها

این سند همهٔ exportهای عمومی `helper` را دسته‌بندی می‌کند. پیش از افزودن dependency یا utility جدید، این فهرست و سپس source همان module را بررسی کنید.

## ۱. مرز helper

helperها framework-agnostic و بدون React/JSX هستند. utility وابسته به package در `lib` و رفتار React در `hooks` قرار می‌گیرد. همهٔ moduleهای این سند CORE هستند و از barrel `@/helper` قابل import‌اند.

در حال حاضر barrel شامل ۲۶ export مستقیم module و namespace جداگانهٔ `prototypes` است؛ data structure نیز ۷ class export می‌کند.

## ۲. قرارداد SSR

هر wrapper مرورگری یک `isSupported()` دارد و در نبود DOM به‌جای throw، پاسخ می‌دهد: `null`، `false`، `'unsupported'` یا Promise رد شده. import کردن barrel روی سرور هیچ global مرورگری را لمس نمی‌کند.

```ts
import { ClipboardApi, GeoLocationAPI } from '@/helper';

if (ClipboardApi.isSupported()) await ClipboardApi.writeText('کد محصول');

// روی سرور: بدون خطا، فقط false
const copied = await ClipboardApi.writeText('کد محصول');
```

برای guard نوشتن از `typeof window === 'undefined'` استفاده کنید؛ optional chaining روی یک global تعریف‌نشده جلوی `ReferenceError` را نمی‌گیرد و `navigator` در Node هم وجود دارد.

## ۳. collection، object و string

- `ArrayAPI` — پایه: `chunk<T>(array,size)`، `findInObject`، `filterByProperties(array,properties,options?)`، `sortAlphabetically` (با `Intl.Collator('fa')` و پایدار).
- `ArrayAPI` — یکتاسازی و گروه‌بندی: `unique`، `uniqueBy`، `groupBy`، `keyBy`، `countBy`، `partition`.
- `ArrayAPI` — دسترسی و تجمیع: `compact`، `first`، `last`، `sum`، `sumBy`، `minBy`، `maxBy`.
- `ArrayAPI` — مجموعه‌ها: `difference(By)`، `intersection(By)`.
- `ArrayAPI` — ویرایش immutable: `move`، `toggle`، `upsert`.
- `ArrayAPI` — تولید و مرتب‌سازی: `range`، `zip`، `shuffle(array,random?)`، `sortBy`.
- `ObjectAPI` — مسیر: `get(object,path,fallback?)`، `set` (immutable)، `has`، `overwrite(state,payload,scope?)`.
- `ObjectAPI` — شکل: `pick`، `omit`، `entries`، `fromEntries`، `mapValues`، `filterKeys`، `isEmpty`، `forEach`، `toArray`.
- `ObjectAPI` — عمیق: `deepClone`، `deepMerge`، `isEqual`.
- `StringAPI` — حالت و شکل: `camelize`، `capitalize`، `kebabCase`، `snakeCase`، `pascalCase`، `truncate`، `slugify`، `stripHtml`، `mask`، `padNumber`، `escapeRegExp`، `normalizeWhitespace`، `isEmpty`.
- `StringAPI` — فارسی: `toPersianDigits`، `toEnglishDigits`، `normalizePersianCharacters`، `normalizeHalfSpace` (همگی به `Convert` واگذار می‌شوند).

```ts
import { ArrayAPI, ObjectAPI, StringAPI } from '@/helper';

const pages = ArrayAPI.chunk([1, 2, 3, 4], 2);
const byCity = ArrayAPI.groupBy(users, (user) => user.city);
const next = ArrayAPI.upsert(users, edited, (user) => user.id); // آرایهٔ تازه

const city = ObjectAPI.get(user, 'address.city', 'نامشخص');
const patched = ObjectAPI.set(user, 'address.city', 'شیراز'); // بدون mutation

const slug = StringAPI.slugify('راهنمای خرید کتاب'); // راهنمای-خرید-کتاب
const phone = StringAPI.mask('09123456789', 4, 2); // 0912*****89
```

قواعد ثابت این لایه: هیچ متدی ورودی caller را تغییر نمی‌دهد، `readonly` array پذیرفته می‌شود، و ورودی نامعتبر به‌جای پاسخ مبهم `RangeError`/`TypeError` می‌دهد (مثلاً `chunk(list, 0)`).

مسیرهای `__proto__`، `constructor` و `prototype` در `get`/`set`/`has`/`overwrite` رد می‌شوند و `deepMerge`/`fromEntries` آن‌ها را نادیده می‌گیرند.

## ۴. تبدیل، عدد و تاریخ

- `Convert.faDigitToEn(value) -> string` و `Convert.enDigitToFa(value) -> string`: تبدیل رقم در هر دو جهت.
- `Convert.arabicCharToFa(value) -> string`: یکسان‌سازی حرف و رقم عربی.
- `Convert.addThousandSeparator(value,separator?) -> string | number`: گروه‌بندی دقیق بخش صحیح.
- `Convert.fileToBase64(event,callback,onError?)` و `fileToText(event,callback,onError?)`: خواندن file input.
- `Convert.colorToRgb(value) -> [number,number,number] | null`: parse کردن hex/rgb.
- `MathAPI`: `separate`، `getDifferencePercent`، `groupOperation`، `plus`، `subtract`، `multiply` و `divide`; عملیات decimal با asset داخلی.
- `DateAPI.gregorianToJalaali(input) -> JalaliDate | null`، `toJalaliDate(input) -> string`، `fromJalali(y,m,d) -> Date`، `parseJalali(value) -> Date | null`، `jalaliWeekDay(input) -> number`، `endOfDayTimestamp(input) -> number` و `toLocalIsoDateTime(input) -> string`.

```ts
import { Convert, DateAPI, MathAPI } from '@/helper';

const normalized = Convert.faDigitToEn('۱۲۳۴');
const amount = MathAPI.plus('0.1', '0.2'); // 0.3
const date = DateAPI.parseJalali('1405/05/28');
```

قرارداد `MathAPI`: ورودی غیرعددی یا غیرمتناهی برابر `0` خوانده می‌شود و تقسیم بر صفر `0` برمی‌گرداند.

محاسبهٔ تقویم در module داخلی انجام می‌شود. توابع سطح پایین آن `gregorianToJalali`، `jalaliToGregorian`، `jalaliMonthLength` و `isJalaliLeapYear` هستند؛ dependency تاریخی اضافه نکنید.

## ۵. browser storage و cache

- `LocalStorageAPI` و `SessionStorageAPI`: `isSupported`، `setItem(name,value,method?) -> boolean`، `getItem<T>(name,method?)`، `read<T>(name)`، `readRaw(name)`، `has`، `deleteItem`، `removeMany(keys)`، `keys`، `getAll` و `clear`; نوع اول `storageListener` هم دارد.
- `CookieAPI`: `getAllCookies`، `setItem(options)`، `getItem(name)`، `has(name)` و `deleteItem(name,scope?)` برای cookieهای قابل دسترس JS.
- `CacheAPI`: `isSupported`، `addAll(urls,version?)`، `match(request)`، `put(request,response,version?)`، `deleteVersion` و `deleteDeprecatedVersions`; همه `Promise<{ success, res }>`.
- `IndexedDB`: wrapper callback و Promise برای open/delete/get/getAll/index query/put/save/edit/delete/cursor؛ نتیجهٔ Promise شکل `{ error, data, event }` دارد.

```ts
import { LocalStorageAPI } from '@/helper';

LocalStorageAPI.setItem('draft', { title: 'یادداشت' }, 'json');

const draft = LocalStorageAPI.read<{ title: string }>('draft');
if (draft.status === 'ok') console.log(draft.value.title);
// 'missing' یعنی کلید نبود، 'invalid' یعنی مقدار خراب بود
```

`getItem` برای هر دو حالت `null` می‌دهد؛ وقتی تفاوت «نبودن» و «خراب بودن» اهمیت دارد از `read` استفاده کنید. برای پاک کردن چند کلید `removeMany(['a','b'])` را صدا بزنید.

هنگام حذف cookie همان `path`/`domain` زمان نوشتن را بدهید، وگرنه مرورگر cookie دیگری را هدف می‌گیرد:

```ts
CookieAPI.setItem({ name: 'ui-hint', value: '1', path: '/', sameSite: 'lax' });
CookieAPI.deleteItem('ui-hint', { path: '/' });
```

هرگز credential را در این storageها یا cookie قابل خواندن JS ذخیره نکنید؛ session auth از httpOnly cookie استفاده می‌کند.

## ۶. file، clipboard و sharing

- `ClipboardApi.writeText(text) -> Promise<boolean>` و `readText() -> Promise<string | null>`: clipboard جدید با fallback مرورگر.
- `FileAPI`: `CreateFile` و helperهای خواندن، URL موقت، تبدیل data URL/base64، نمایش و download.
- `ShareAPI.isSupported()`، `canShare(data?) -> boolean` و `share(data?) -> Promise<boolean>`.
- `NavigatorAPI.canPickContacts()`، `pickContacts(properties,options?)`، `isOnline()`، `onConnectionChange(cb)` و `vibrate(pattern)`.

```ts
import { FileAPI } from '@/helper';

const { revoke } = FileAPI._downloadFile(file, 'report.pdf');
// URL موقت خودکار آزاد می‌شود؛ اگر زودتر مطمئن شدید revoke() را صدا بزنید
```

`_downloadFile` و `_showFileInNewTab` مقدار `{ url, revoke }` برمی‌گردانند. object URL را در همان لحظه آزاد نکنید؛ مرورگر هنوز آن را نخوانده است.

## ۷. media، location و notification

- `MediaAPI.getUserMedia(constraints?)`، `getDisplayMedia(options?)`، `recordMedia(constraints?,recorderOptions?)` و `stopStream(stream)`؛ خطاها همیشه `Error` هستند.
- `GeoLocationAPI.getCurrentPosition(options?) -> Promise<GeolocationPosition>` و `watch(onPosition,onError?,options?) -> { stop, supported }`.
- `NotificationAPI.requestPermission() -> Promise<NotificationOutcome>` و `notif(title,options?)`.
- `userAgentAPI.getOS()`، `isMobile()`، `isStandalone()`، `getLanguage()` و `getUserAgent()`.

```ts
import { GeoLocationAPI, MediaAPI } from '@/helper';

const watch = GeoLocationAPI.watch((position) => setPoint(position.coords));
// در cleanup:
watch.stop();

const { recorder, stream } = await MediaAPI.recordMedia({ audio: true });
// پس از پایان ضبط، منبع را آزاد کنید تا چراغ دستگاه خاموش شود
MediaAPI.stopStream(stream);
```

موقعیت‌یابی مستمر یک stream است، پس با callback تحویل داده می‌شود نه Promise. `requestPermission` سه حالت را از هم جدا می‌کند: `'unsupported'` (نبود API)، `'error'` (شکست درخواست) و مقدار واقعی permission.

این APIها به permission و browser support وابسته‌اند؛ failure و نبود capability را در caller مدیریت کنید.

## ۸. DOM، history، URL و observer

- `DomElementAPI(tag)`: ساخت element و `setProperties`، `addClassname`، `toggleClassname`، `removeClassname`، `mount`، `unmount`; همچنین `DomElementAPI.from(element)` برای element موجود.
- `HistoryAPI.pushState(data,url?,scrollRestoration?)`، `replaceState`، `getStateData()`، `back()`، `forward()` و `getLength()`.
- `UrlApi(url?)`: `getProperties`، `setProperties`، `removeProperties` و `toString`; staticهای `getLastQueryValue`، `pushQuery`، `objToQuery` و `insertQuery`.
- `Observer`: `subscribe` (خودش unsubscribe برمی‌گرداند)، `unsubscribe`، `notify`، `clear`، `size` و singleton `getInstance()`.

```ts
import { Observer, UrlApi } from '@/helper';

const href = UrlApi.insertQuery('/products', { page: 2, search: null });

const observer = new Observer<number>();
const off = observer.subscribe((value) => console.log(value));
observer.notify(1);
off();
```

مقدارهای `getProperties().query` رمزگشایی‌شده‌اند و `setProperties` فقط عضوهای قابل نوشتن `URL` را می‌پذیرد.

داخل component معمولاً `useRoutes` و APIهای React را ترجیح دهید؛ این moduleها برای utility مستقل‌اند.

## ۹. service worker و console

- `ServiceWorker.isSupported()`، `register(path?,options?,controller?)`، `unregisterAll`، `get`، `checkForUpdates` و `skipWaiting`.
- `ConsoleAPI.styledLog(content,config?)`: log توسعه با style.

ثبت اصلی SW را bootstrap برنامه انجام می‌دهد؛ component نباید دوباره آن را register کند.

## ۱۰. data structureها

- `Stack<T>`: `push`، `pop`، `peek`، `has`، `clear`، `size`، `isEmpty` و `toArray()` (کپی، از بالا به پایین قابل iterate).
- `Queue<T>`: `enqueue`، `dequeue`، `peek`، `has`، `clear`، `size`، `isEmpty` و `toArray()`.
- `LinkedList<T>`: `append`/`prepend`/`insertAfter`/`find`/`has`/`delete`/`clear`/`size`/`toArray()` (node) و `values()` (مقدار).
- `HashTable<T>`: `hash`، `set`، `get`، `has`، `delete`، `keys`، `entries`، `toArray` و `clear`؛ برخورد کلیدها با زنجیره مدیریت می‌شود.
- `Graph<T>`: `addNode`، `addEdge`، `removeEdge`، `removeNode`، `hasNode`، `getNode`، `neighbors`، `nodeIds`، `bfs` و `dfs`.
- `AVLTree<T extends number | string>`: `add`، `find`، `has`، `toArray()` مرتب، `depth` و `size`؛ درخت پس از هر درج متوازن می‌شود.
- `Tree`: درخت مسیرمحور با `add('a/b/c')`، `remove`، `find`، `has`، `size` و `toArray()`.

```ts
import { Queue, Stack } from '@/helper';

const stack = new Stack<number>([1]);
stack.push(2);
const last = stack.pop();

const queue = new Queue<string>();
queue.enqueue('job');
const first = queue.dequeue();
```

constructor این classها از collection ورودی کپی می‌گیرد، پس آرایهٔ caller با state داخلی مشترک نمی‌شود. در `HashTable`، `size` تعداد bucket (آرگومان constructor) و `length` تعداد آیتم ذخیره‌شده است.

## ۱۱. داده‌های prototype

namespace `prototypes` جدول‌های `persianDigitProtoType`، `arabicCharProtoType`، `jalaliMonths`، `jalaliWeekDays`، `geoMonths` و `geoWeekDays` را export می‌کند. جدول مشابهی در feature نسازید.

## ۱۲. APIهای deprecated

اینها فقط برای سازگاری باقی مانده‌اند و به نسخهٔ درست delegate می‌کنند؛ در کد جدید از ستون سمت راست استفاده کنید.

| قدیمی                          | جایگزین                                      |
| ------------------------------ | -------------------------------------------- |
| `MathAPI.multipy`              | `MathAPI.multiply`                           |
| `MathAPI.seperate`             | `MathAPI.separate`                           |
| `ObjectAPI.map`                | `ObjectAPI.forEach` یا `ObjectAPI.mapValues` |
| `GeoLocationAPI.watchPosition` | `GeoLocationAPI.watch`                       |

## ۱۳. اشتباهات رایج

- افزودن React یا JSX به helper.
- نصب package برای قابلیتی که این کاتالوگ دارد.
- استفاده از browser API بدون `isSupported` یا permission check.
- ذخیرهٔ token در storageهای قابل خواندن JS.
- mutate کردن آرایه یا object ورودی به‌جای استفاده از خروجی تازه.
- آزاد کردن object URL بلافاصله بعد از `download`/`open`.
- استفاده از `stripHtml` به‌عنوان sanitizer امنیتی؛ خروجی آن فقط برای نمایش متن است.
- ویرایش یا restyle کردن subtreeهای vendored داخل IndexedDB و math asset.
- کپی کردن جدول ماه، روز یا ارقام.

## بعد از این چه بخوانم؟

[rtl.md](./rtl.md) مصرف تبدیل‌ها و تاریخ و [pwa.md](./pwa.md) کاربرد ServiceWorker را توضیح می‌دهند.

منابع واقعی: [barrel helperها](../src/helper/index.ts)، [DateAPI](../src/helper/date-api/date-api.ts) و [IndexedDB](../src/helper/indexed-db/indexed-db.ts).
