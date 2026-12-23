export const SWIFT_VARIABLE_TYPES = [
    'String',
    'Int',
    'Double',
    'Bool',
    '[String]',
    'Color'
];

const STORAGE_KEY = 'xratch.variableTypes.v1';

export const loadVariableTypes = () => {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch (error) {
        return {};
    }
};

export const setVariableType = (name, swiftType, isState = true) => {
    const trimmed = String(name || '').trim();
    if (!trimmed) return;
    const all = loadVariableTypes();
    all[trimmed] = {
        type: SWIFT_VARIABLE_TYPES.includes(swiftType) ? swiftType : 'String',
        isState: Boolean(isState)
    };
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch (error) { /* ignore storage errors */ }
};

export const getVariableType = name => loadVariableTypes()[String(name || '').trim()] || {type: 'String', isState: true};
