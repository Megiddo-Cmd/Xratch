import xratchLogo from '../../../components/menu-bar/xratch-logo.svg';

export default [
    {
        name: 'Foundation',
        extensionId: 'xratchui',
        iconURL: xratchLogo,
        insetIconURL: xratchLogo,
        description: '날짜, 문자열, URL, JSON 인코딩/디코딩 등 Swift 기본 모듈.',
        tags: ['modules'],
        featured: true
    },
    {
        name: 'Combine',
        extensionId: 'xratchui',
        iconURL: xratchLogo,
        insetIconURL: xratchLogo,
        description: '비동기 이벤트 스트림과 Publisher/Subscriber 반응형 프로그래밍 모듈.',
        tags: ['modules'],
        featured: true
    },
    {
        name: 'SwiftData',
        extensionId: 'xratchui',
        iconURL: xratchLogo,
        insetIconURL: xratchLogo,
        description: '@Model 선언 기반 로컬 데이터 저장 및 쿼리 모듈.',
        tags: ['modules'],
        featured: true
    },
    {
        name: 'MapKit',
        extensionId: 'xratchui',
        iconURL: xratchLogo,
        insetIconURL: xratchLogo,
        description: '지도 표시, 위치 마커, 경로 탐색용 Apple 지도 모듈.',
        tags: ['modules'],
        featured: true
    },
    {
        name: 'Charts',
        extensionId: 'xratchui',
        iconURL: xratchLogo,
        insetIconURL: xratchLogo,
        description: '막대·선·원형 차트를 선언적으로 그리는 Swift Charts 모듈.',
        tags: ['modules'],
        featured: true
    },
    {
        name: 'Observation',
        extensionId: 'xratchui',
        iconURL: xratchLogo,
        insetIconURL: xratchLogo,
        description: '@Observable 기반 Swift 상태 관찰 및 자동 UI 갱신 모듈.',
        tags: ['modules'],
        featured: true
    },
    {
        name: 'AVFoundation',
        extensionId: 'xratchui',
        iconURL: xratchLogo,
        insetIconURL: xratchLogo,
        description: '오디오·비디오 재생 및 미디어 처리 모듈.',
        tags: ['modules'],
        featured: true
    }
];

export const galleryLoading = {
    name: 'Foundation',
    extensionId: 'xratchui',
    iconURL: xratchLogo,
    description: 'Built-in Swift module.',
    tags: ['modules'],
    featured: true,
    disabled: true
};

export const galleryMore = galleryLoading;
export const galleryError = galleryLoading;
