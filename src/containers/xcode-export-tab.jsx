/* eslint-disable react/jsx-no-literals -- Static labels for the local export interface. */
import React from 'react';
import {buildXcodeProjectFiles, createXcodeProjectZip} from '../../swift-codegen/src/xcode-export.js';
import {
    XCODE_MIN_VERSIONS,
    XCODE_PROJECT_TYPES,
    loadXcodeSettings,
    saveXcodeSettings,
    subscribeXcodeSettings
} from '../lib/xcode-settings.js';
import {useUIProject} from '../lib/ui-project-context.jsx';
import styles from '../components/gui/gui.css';

const XcodeExportTab = () => {
    const {ast, blockDiagnostics} = useUIProject();
    const [appName, setAppName] = React.useState('XratchApp');
    const [bundleIdentifier, setBundleIdentifier] = React.useState('com.example.xratchapp');
    const [xcodeSettings, setXcodeSettings] = React.useState(() => loadXcodeSettings());
    const [status, setStatus] = React.useState('');
    const [working, setWorking] = React.useState(false);

    React.useEffect(() => subscribeXcodeSettings(next => setXcodeSettings(next)), []);

    const {projectType, deploymentTarget} = xcodeSettings;
    const updateSettings = patch => {
        const next = saveXcodeSettings({...xcodeSettings, ...patch});
        setXcodeSettings(next);
    };

    const project = React.useMemo(
        () => buildXcodeProjectFiles({ast, appName, bundleIdentifier, deploymentTarget, projectType, blockDiagnostics}),
        [ast, appName, bundleIdentifier, deploymentTarget, projectType, blockDiagnostics]
    );
    const errors = project.diagnostics.filter(item => item.severity === 'error');

    const exportProject = async () => {
        setWorking(true);
        setStatus('프로젝트 파일 및 ZIP 생성 중…');
        try {
            const result = await createXcodeProjectZip({ast, appName, bundleIdentifier, deploymentTarget, projectType, blockDiagnostics});
            if (!result.zip) {
                setStatus('내보내기 중단: 아래 구조 검증 오류를 먼저 수정하세요.');
                return;
            }
            const url = URL.createObjectURL(result.zip);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${result.projectName}-Xcode-Project.zip`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            setStatus(`${Object.keys(result.files).length}개 파일 ZIP 내보내기 완료. 빌드·서명·IPA 생성은 수행되지 않았습니다.`);
        } catch (error) {
            setStatus(`내보내기 실패: ${error?.message || 'Unexpected packaging error.'}`);
        } finally {
            setWorking(false);
        }
    };

    return (
        <section className={styles.xcodeExportPanel}>
            <header className={styles.uiPanelHeader}>
                <div>
                    <strong>{'Xcode 프로젝트 내보내기'}</strong>
                    <span>{'고급 설정과 동기화됩니다. 빌드 없이 SwiftUI 코드와 .xcodeproj ZIP만 생성합니다.'}</span>
                </div>
            </header>
            <div className={styles.exportSettings}>
                <label>
                    {'Product name'}
                    <input value={appName} onChange={event => setAppName(event.target.value)} />
                </label>
                <label>
                    {'Bundle identifier'}
                    <input value={bundleIdentifier} onChange={event => setBundleIdentifier(event.target.value)} />
                </label>
                <label>
                    {'Xcode 프로젝트 타입'}
                    <select
                        value={projectType}
                        onChange={event => updateSettings({projectType: event.target.value})}
                    >
                        {XCODE_PROJECT_TYPES.map(item => (
                            <option key={item.id} value={item.id}>{item.label}</option>
                        ))}
                    </select>
                </label>
                <label>
                    {'최소 OS 버전 (18.0 ~ 26.0)'}
                    <select
                        value={deploymentTarget}
                        onChange={event => updateSettings({deploymentTarget: event.target.value})}
                    >
                        {XCODE_MIN_VERSIONS.map(version => (
                            <option key={version} value={version}>{version}</option>
                        ))}
                    </select>
                </label>
            </div>
            <div className={styles.exportChecklist}>
                <strong>{'구조 검증 (컴파일 없음)'}</strong>
                <div>{Object.keys(project.files).map(path => <span key={path}>{`✓ ${path}`}</span>)}</div>
                {errors.length > 0 && (
                    <div className={styles.exportErrors} role="alert">
                        {errors.map((item, index) => <p key={`${item.path}-${index}`}>{`${item.path}: ${item.message}`}</p>)}
                    </div>
                )}
                {project.diagnostics.filter(item => item.severity !== 'error').map((item, index) => (
                    <p className={styles.exportWarning} key={`${item.path || item.opcode}-${index}`}>
                        {`${item.path || item.opcode}: ${item.message}`}
                    </p>
                ))}
            </div>
            <button className={styles.exportButton} type="button" disabled={working || errors.length > 0} onClick={exportProject}>
                {working ? 'ZIP 준비 중…' : 'Xcode 프로젝트 ZIP 내보내기'}
            </button>
            {status && <p className={styles.exportStatus} role="status">{status}</p>}
            <p className={styles.uiApproxNote}>
                {'Xratch는 Swift 컴파일, Xcode 빌드, 코드 서명, IPA 생성 및 배포를 수행하지 않습니다. 내보낸 프로젝트를 macOS의 Xcode에서 직접 열어 빌드하세요.'}
            </p>
        </section>
    );
};

export default XcodeExportTab;
