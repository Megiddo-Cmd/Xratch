export const XCODE_PROJECT_TYPES = [
    {id: 'ios-app', label: 'iOS App (SwiftUI)'},
    {id: 'macos-app', label: 'macOS App (SwiftUI)'},
    {id: 'multiplatform-app', label: 'Multiplatform App (iOS + macOS)'},
    {id: 'widget-extension', label: 'Widget Extension (Scaffold)'},
    {id: 'app-clip', label: 'App Clip (Scaffold)'},
    {id: 'ios-unit-tests', label: 'iOS App + Unit Tests'}
];

export const XCODE_MIN_VERSIONS = [
    '18.0', '19.0', '20.0', '21.0', '22.0', '23.0', '24.0', '25.0', '26.0'
];

export const DEFAULT_XCODE_SETTINGS = {
    projectType: 'ios-app',
    deploymentTarget: '18.0'
};

const STORAGE_KEY = 'xratch.xcodeSettings.v1';
const CHANGE_EVENT = 'xratch:xcode-settings-changed';

export const normalizeXcodeSettings = input => {
    const projectType = XCODE_PROJECT_TYPES.some(item => item.id === input?.projectType)
        ? input.projectType
        : DEFAULT_XCODE_SETTINGS.projectType;
    const deploymentTarget = XCODE_MIN_VERSIONS.includes(String(input?.deploymentTarget))
        ? String(input.deploymentTarget)
        : DEFAULT_XCODE_SETTINGS.deploymentTarget;
    return {projectType, deploymentTarget};
};

export const loadXcodeSettings = () => {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return {...DEFAULT_XCODE_SETTINGS};
        return normalizeXcodeSettings(JSON.parse(raw));
    } catch (error) {
        return {...DEFAULT_XCODE_SETTINGS};
    }
};

export const saveXcodeSettings = next => {
    const normalized = normalizeXcodeSettings(next);
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch (error) {
        // localStorage may be unavailable
    }
    try {
        window.dispatchEvent(new CustomEvent(CHANGE_EVENT, {detail: normalized}));
    } catch (error) {
        // CustomEvent may be unavailable in non-browser tests
    }
    return normalized;
};

export const subscribeXcodeSettings = callback => {
    const handler = event => callback(normalizeXcodeSettings(event.detail));
    window.addEventListener(CHANGE_EVENT, handler);
    return () => window.removeEventListener(CHANGE_EVENT, handler);
};
