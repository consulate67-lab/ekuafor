const PIN_KEY = 'saloon_pinned_company_v1';
const PROMPT_KEY = 'saloon_shortcut_prompt_v1';
/** Ana ekrana bir kez eklendiyse yeni QR’da tekrar “yükle” gösterme */
const INSTALLED_KEY = 'saloon_pwa_installed_v1';

export type ShortcutPromptState = 'pending' | 'accepted' | 'dismissed';

export function getPinnedCompanyId(): number | null {
  try {
    const n = Number(localStorage.getItem(PIN_KEY));
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function setPinnedCompanyId(id: number) {
  try {
    localStorage.setItem(PIN_KEY, String(id));
  } catch {
    /* ignore */
  }
}

export function clearPinnedCompanyId() {
  try {
    localStorage.removeItem(PIN_KEY);
  } catch {
    /* ignore */
  }
}

function promptMap(): Record<string, ShortcutPromptState> {
  try {
    const raw = localStorage.getItem(PROMPT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ShortcutPromptState>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getShortcutPromptState(companyId: number): ShortcutPromptState {
  return promptMap()[String(companyId)] || 'pending';
}

export function markSaloonAppInstalled() {
  try {
    localStorage.setItem(INSTALLED_KEY, '1');
  } catch {
    /* ignore */
  }
}

/**
 * Kullanıcı ana ekrana eklediğini onayladı / PWA içinde.
 * Sadece açık kurulum işareti — “accepted” prompt durumu kurulum sayılmaz
 * (yoksa ikinci QR yükleme kapısını yanlışlıkla atlıyordu / karışıyordu).
 */
export function hasSaloonAppInstalled(): boolean {
  if (isStandaloneDisplay()) return true;
  try {
    return localStorage.getItem(INSTALLED_KEY) === '1';
  } catch {
    return false;
  }
}

export function setShortcutPromptState(companyId: number, state: ShortcutPromptState) {
  try {
    const next = { ...promptMap(), [String(companyId)]: state };
    localStorage.setItem(PROMPT_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

/** PWA / ana ekran kısayolu olarak mı açık? */
export function isStandaloneDisplay(): boolean {
  try {
    if (window.matchMedia('(display-mode: standalone)').matches) return true;
    const nav = window.navigator as Navigator & { standalone?: boolean };
    if (nav.standalone) return true;
    return false;
  } catch {
    return false;
  }
}

export function isIosDevice(): boolean {
  const ua = navigator.userAgent || '';
  if (/iphone|ipad|ipod/i.test(ua)) return true;
  // iPadOS 13+ masaüstü Safari UA’sı gösterebilir
  try {
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  } catch {
    return false;
  }
}

/** Instagram / Facebook / WhatsApp içi tarayıcı — Ana Ekrana Ekle yok */
export function isInAppBrowser(): boolean {
  const ua = navigator.userAgent || '';
  return /FBAN|FBAV|Instagram|Line\/|Twitter|MicroMessenger|WhatsApp|CriOS.+Mobile(?!.*Safari)|; wv\)/i.test(
    ua,
  );
}

export function isSafariBrowser(): boolean {
  const ua = navigator.userAgent || '';
  if (isInAppBrowser()) return false;
  // Safari: Version/…Safari, Chrome/CriOS değil
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|Chrome|Chromium|Android/i.test(ua);
  return isSafari || (isIosDevice() && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua));
}

/**
 * Manifest’i blob ile değiştirme — Safari A2HS için statik /manifest.json şart.
 * Yalnızca başlık / tema güncellenir.
 */
export function applyCompanyManifest(input: {
  companyId: number;
  name: string;
  themeColor?: string;
}) {
  try {
    let link = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      link.href = './manifest.json';
      document.head.appendChild(link);
    } else if (link.href.startsWith('blob:')) {
      // Eski blob manifest’i kaldır — Safari kurulum kimliğini bozuyordu
      URL.revokeObjectURL(link.href);
      link.href = './manifest.json';
    }
    document.title = 'Saloon';
    const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (appleTitle) appleTitle.setAttribute('content', 'Saloon');
    if (input.themeColor) {
      const theme = document.querySelector('meta[name="theme-color"]');
      if (theme) theme.setAttribute('content', input.themeColor);
    }
    void input.companyId;
    void input.name;
  } catch {
    /* ignore */
  }
}
