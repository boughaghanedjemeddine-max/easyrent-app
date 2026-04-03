# EasyRent - Desktop Application

نظام إدارة أسطول السيارات - تطبيق مكتبي متكامل مبني بـ Electron + React + Vite

---

## 🚀 البيئة والتقنيات

| التقنية | الإصدار | الغرض |
|---------|---------|-------|
| Electron | 40+ | إطار التطبيق المكتبي |
| React | 18 | واجهة المستخدم |
| Vite | 5 | أداة البناء |
| TypeScript | 5 | الكتابة الصارمة |
| electron-builder | آخر إصدار | تعبئة وتوزيع التطبيق |
| electron-updater | آخر إصدار | التحديث التلقائي |

---

## 📁 هيكل الملفات المضافة

```
EasyRent/
├── electron/
│   ├── main.ts          ← العملية الرئيسية (Main Process)
│   └── preload.ts       ← سكريبت البريلود (IPC Bridge)
├── src/
│   ├── electron.d.ts    ← تعريفات TypeScript لـ window.electronAPI
│   ├── hooks/
│   │   └── use-electron.tsx  ← Hook للتفاعل مع Electron
│   └── components/
│       └── updater/
│           └── UpdaterNotification.tsx  ← واجهة التحديث التلقائي
├── build/
│   ├── icons/           ← أيقونات التطبيق (مطلوب إضافتها)
│   ├── entitlements.mac.plist  ← صلاحيات macOS
│   └── installer.nsh    ← سكريبت NSIS المخصص
├── public/
│   └── icon.svg         ← أيقونة التطبيق (SVG)
├── scripts/
│   └── generate-icons.js  ← سكريبت توليد الأيقونات
├── electron-builder.yml   ← إعدادات البناء والتوزيع
└── vite.config.ts         ← مُحدَّث بإضافة electron plugin
```

---

## 🛠️ أوامر التطوير

```bash
# تشغيل التطبيق في وضع التطوير (يفتح نافذة Electron)
npm run electron:dev

# معاينة سريعة للتطبيق بعد البناء
npm run electron:preview

# تطوير الواجهة فقط عبر المتصفح
npm run dev
```

---

## 📦 أوامر البناء والتوزيع

```bash
# بناء للويندوز (NSIS + Portable)
npm run electron:build:win

# بناء لـ macOS (DMG)
npm run electron:build:mac

# بناء لجميع المنصات
npm run electron:build
```

الملفات الناتجة تظهر في مجلد `release/`:
- `EasyRent Setup 1.0.0.exe` — مثبّت NSIS
- `EasyRent-Portable-1.0.0.exe` — نسخة محمولة
- `EasyRent-1.0.0.dmg` — مثبّت macOS

---

## 🎨 إضافة الأيقونات (مطلوب قبل البناء)

1. أنشئ أيقونة PNG بحجم **512×512** أو **1024×1024** (خلفية شفافة)
2. ضع الملف في `public/icon.png` (لوقت التشغيل)
3. حوّل إلى `.ico` للويندوز → ضع في `build/icons/icon.ico`
4. حوّل إلى `.icns` لـ macOS → ضع في `build/icons/icon.icns`

أو استخدم السكريبت التلقائي:
```bash
npm install --save-dev sharp
npm run generate-icons
```

أدوات تحويل أونلاين:
- ICO: https://convertico.com
- ICNS: https://cloudconvert.com/png-to-icns

---

## 🔄 نظام التحديث التلقائي

التحديث التلقائي يعمل عبر **GitHub Releases** عند النشر.

### الإعداد:
1. عدّل `electron-builder.yml` وأضف اسم مستخدم GitHub الخاص بك:
   ```yaml
   publish:
     owner: your-github-username
     repo: EasyRent
   ```
2. أضف `GH_TOKEN` كـ environment variable أو في CI/CD
3. عند إصدار نسخة جديدة، أنشئ **GitHub Release** بوسم الإصدار (مثل `v1.1.0`)

---

## 🖥️ ميزات التطبيق المكتبي

- ✅ نافذة مكتبية كاملة مع أبعاد قابلة للتغيير
- ✅ أيقونة System Tray مع قائمة سياق
- ✅ قائمة تطبيق عربية كاملة
- ✅ منع فتح نسخ متعددة من التطبيق
- ✅ دعم شريط العنوان لـ macOS (hiddenInset)
- ✅ حماية أمنية (contextIsolation, no nodeIntegration)
- ✅ التحديث التلقائي مع واجهة مستخدم للإشعار
- ✅ IPC Bridge آمن بين Main/Renderer processes
- ✅ تعريفات TypeScript كاملة لـ `window.electronAPI`

---

## 🔧 استخدام Electron API في المكونات

```tsx
import { useElectron } from '@/hooks/use-electron'

function MyComponent() {
  const { isElectron, appVersion, platform, api } = useElectron()

  if (!isElectron) return <p>يعمل في المتصفح</p>

  return (
    <div>
      <p>الإصدار: {appVersion}</p>
      <p>النظام: {platform}</p>
      <button onClick={() => api?.minimizeWindow()}>تصغير</button>
    </div>
  )
}
```

---

## 🔐 الأمان

- `contextIsolation: true` — عزل كامل بين السياقات
- `nodeIntegration: false` — لا وصول مباشر لـ Node.js من الـ Renderer
- `sandbox: false` — مطلوب لـ preload مع contextBridge
- الروابط الخارجية تُفتح في المتصفح الافتراضي فقط
- التنقل إلى عناوين URL خارجية محظور في وضع الإنتاج

---

## 📋 متطلبات البناء

- **Node.js** 18+
- **npm** 9+
- **Windows**: لا يحتاج أدوات إضافية
- **macOS**: تحتاج Xcode Command Line Tools
- **بناء متقاطع**: غير موصى به — ابنِ على نفس نظام التشغيل المستهدف
