import xratchLogo from '../../../components/menu-bar/xratch-logo.svg';

export default [
    {
        name: 'SwiftUI',
        extensionId: 'xratchui',
        iconURL: xratchLogo,
        insetIconURL: xratchLogo,
        description: 'Swift / SwiftUI syntax blocks for layout, controls, @State bindings, and view modifiers.',
        tags: ['swiftui'],
        featured: true
    }
];

export const galleryLoading = {
    name: 'SwiftUI',
    extensionId: 'xratchui',
    iconURL: xratchLogo,
    description: 'Built-in SwiftUI extension.',
    tags: ['swiftui'],
    featured: true,
    disabled: true
};

export const galleryMore = galleryLoading;
export const galleryError = galleryLoading;
