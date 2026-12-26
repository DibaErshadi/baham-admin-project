# animation و Motion

این سند قرارداد حرکت، presetهای مشترک و reduced motion را توضیح می‌دهد. پیش از افزودن animation جدید بررسی کنید که preset یا surface مشترک موجود پاسخ‌گو نیست.

## ۱. منبع مشترک

کتابخانهٔ motion در `lib` توکن‌های easing، duration، distance، spring، variant و interaction را export می‌کند. مصرف استاندارد از namespace `motionPresets` است.

```tsx
import { motion } from 'framer-motion';

import { motionPresets } from '@/lib';

<motion.div variants={motionPresets.fadeUp()} initial='hidden' animate='visible' />;
```

## ۲. کاتالوگ presetها

- easing: `EASE`، `EASE_OUT`، `EASE_IN_OUT` و `EASE_BACK`؛ گروه `easings`.
- timing: `DURATION` و `DISTANCE`.
- spring: `SPRING`، `SPRING_SOFT`، `SPRING_STIFF`، سازنده‌های transition/spring و گروه `transitions`.
- fade: `fade`، `fadeUp`، `fadeDown`، `fadeLeft` و `fadeRight`؛ گروه `fades`.
- transform: `slide`، `scaleIn`، `zoom` و `expandHeight`؛ گروه‌های `slides` و `scales`.
- sequence: `staggerContainer`، `staggerItem` و `staggerSurface`؛ گروه `containers`.
- interaction: `hoverLift`، `hoverGrow`، `hoverPop`، `tap`، `tapSoft` و `focusRing`.
- page: `pageTransition`، `pageFade` و `pageSlide`؛ گروه `pages`.
- loop: `pulseDot`، `wobble`، `float` و `breathe` زیر `loops`.

## ۳. نمونه‌های اصلی

```tsx
<motion.button
	whileHover={motionPresets.hoverLift}
	whileTap={motionPresets.tap}
	transition={motionPresets.SPRING}
>
	ذخیره
</motion.button>
```

```tsx
<motion.ul variants={motionPresets.staggerContainer()} initial='hidden' animate='visible'>
	{items.map((item) => (
		<motion.li key={item.id} variants={motionPresets.staggerItem()}>
			{item.name}
		</motion.li>
	))}
</motion.ul>
```

برای tbody یا childهایی که wrapper motion نمی‌پذیرند، utility کلاس `.animate-rows` فرزندان مستقیم را stagger می‌کند.

## ۴. reduced motion

`LayoutProvider` کل tree را با MotionConfig و preference کاربر پوشش می‌دهد؛ برای component motion عادی guard جدا نسازید. templateهای route و component `FramerAnimate` guard موجود را نگه می‌دارند، چون در حالت reduced wrapper را کاملاً حذف می‌کنند.

CSS animation utility نیز block مخصوص reduced motion دارد.

## ۵. page transition

route-group templateهای `(dashboard)` و `(sign)` از `pageTransition` استفاده می‌کنند. transition صفحه در root template قرار نمی‌گیرد. template می‌تواند هنگام reduced motion فقط children را برگرداند.

## ۶. CSS و Framer

- Framer مالک transform inline عنصر motion است؛ transform utility Tailwind را روی همان عنصر ترکیب نکنید.
- `transition-all` را کنار motion محدود کنید تا CSS با loop رقابت نکند.
- `motion.*` تمام `boxProps` یک عنصر HTML را بدون conflict تایپی نمی‌پذیرد؛ class را با `cn()` منتقل کنید.
- الگوهای معمول فقط transform و opacity را animate می‌کنند؛ `expandHeight` استثنای آگاهانه برای accordion است.

## ۷. چه زمانی preset جدید بسازیم؟

اگر choreography دوبار تکرار شد، preset مشترک اضافه کنید. حرکت واقعاً یک‌باره می‌تواند shape محلی داشته باشد، اما duration/easing/spring را از tokenهای مشترک می‌گیرد.

بهتر است motion را به surface مشترک مانند PageHeader، PrimaryTable یا navigation اضافه کنید تا call siteها تکرار نشوند.

## ۸. اشتباهات رایج

- easing array یا variant معمولی inline.
- guard reduced motion تکراری در هر component.
- animation layout-heavy بدون ضرورت.
- Tailwind transform روی عنصر تحت کنترل Framer.
- page transition در root.
- wrapper motion نامعتبر داخل table.
- کپی choreography در چند feature.

## بعد از این چه بخوانم؟

[components.md](./components.md) قرارداد surface و [styles.md](./styles.md) tokenهای CSS را توضیح می‌دهند.

منابع واقعی: [motion presets](../src/lib/motion.ts)، [template داشبورد](../src/app/%28dashboard%29/template.tsx) و [CSS animation](../src/assets/styles/utilities/animation.css).
