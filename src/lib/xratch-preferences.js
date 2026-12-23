const STORAGE_KEY = 'xratch.preferences.v1';
const CHANGE_EVENT = 'xratch:preferences-changed';

export const DEFAULT_PREFERENCES = {
    autoTranslateBlocks: true,
    readabilityMode: false,
    lowGlassMode: false,
    colorMode: 'dark'
};

export const SWIFT_LABELS = {
    ko: {
        blocks: '블록',
        swift: 'Swift 코드',
        designer: 'UI 계층',
        importTab: 'import',
        structTab: '구조체',
        variablesTab: '변수 (@State)',
        typedStateTab: '타입 변수',
        viewTab: 'SwiftUI View',
        modifierTab: '꾸미기',
        flowTab: '흐름 / 함수'
    },
    en: {
        blocks: 'Blocks',
        swift: 'Swift Code',
        designer: 'UI Tree',
        importTab: 'import',
        structTab: 'Structs',
        variablesTab: 'Variables (@State)',
        typedStateTab: 'Typed State',
        viewTab: 'SwiftUI View',
        modifierTab: 'Modifiers',
        flowTab: 'Flow / func'
    },
    ja: {
        blocks: 'ブロック',
        swift: 'Swift コード',
        designer: 'UI 階層',
        importTab: 'import',
        structTab: '構造体',
        variablesTab: '変数 (@State)',
        typedStateTab: '型付き状態',
        viewTab: 'SwiftUI View',
        modifierTab: '修飾子',
        flowTab: 'フロー / 関数'
    },
    zh: {
        blocks: '积木',
        swift: 'Swift 代码',
        designer: 'UI 层级',
        importTab: 'import',
        structTab: '结构体',
        variablesTab: '变量 (@State)',
        typedStateTab: '类型状态',
        viewTab: 'SwiftUI View',
        modifierTab: '修饰器',
        flowTab: '流程 / 函数'
    }
};

export const translateSwiftLabel = (key, locale = 'ko', enabled = true) => {
    if (!enabled) return SWIFT_LABELS.en[key] || key;
    const lower = String(locale || 'ko').toLowerCase();
    const lang = lower.startsWith('ja') ? 'ja' : (lower.startsWith('zh') ? 'zh' : (lower.startsWith('en') ? 'en' : 'ko'));
    return SWIFT_LABELS[lang]?.[key] || SWIFT_LABELS.ko[key] || key;
};

export const applyPreferenceClasses = prefs => {
    try {
        const root = document.documentElement;
        root.classList.toggle('xratch-readable-mode', Boolean(prefs.readabilityMode));
        root.classList.toggle('xratch-low-glass', Boolean(prefs.lowGlassMode));
        root.classList.toggle('xratch-light-mode', prefs.colorMode === 'light');
    } catch (error) {
        // Non-browser environment
    }
};

export const loadXratchPreferences = () => {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        const prefs = {
            autoTranslateBlocks: parsed.autoTranslateBlocks !== false,
            readabilityMode: Boolean(parsed.readabilityMode),
            lowGlassMode: Boolean(parsed.lowGlassMode),
            colorMode: parsed.colorMode === 'light' ? 'light' : 'dark'
        };
        applyPreferenceClasses(prefs);
        return prefs;
    } catch (error) {
        return {...DEFAULT_PREFERENCES};
    }
};

export const saveXratchPreferences = next => {
    const prefs = {
        autoTranslateBlocks: Boolean(next.autoTranslateBlocks),
        readabilityMode: Boolean(next.readabilityMode),
        lowGlassMode: Boolean(next.lowGlassMode),
        colorMode: next.colorMode === 'light' ? 'light' : 'dark'
    };
    applyPreferenceClasses(prefs);
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (error) { /* ignore storage failure */ }
    try {
        window.dispatchEvent(new CustomEvent(CHANGE_EVENT, {detail: prefs}));
    } catch (error) { /* ignore event failure */ }
    return prefs;
};

export const subscribeXratchPreferences = callback => {
    const handler = event => callback(event.detail);
    window.addEventListener(CHANGE_EVENT, handler);
    return () => window.removeEventListener(CHANGE_EVENT, handler);
};
