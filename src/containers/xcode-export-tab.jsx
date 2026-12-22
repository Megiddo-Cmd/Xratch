/* eslint-disable react/jsx-no-literals -- Static labels for the local export interface. */
import React from 'react';
import {buildXcodeProjectFiles, createXcodeProjectZip} from '../../swift-codegen/src/xcode-export.js';
import {useUIProject} from '../lib/ui-project-context.jsx';
import styles from '../components/gui/gui.css';

const XcodeExportTab = () => {
    const {ast, blockDiagnostics} = useUIProject();
    const [appName, setAppName] = React.useState('XratchApp');
    const [bundleIdentifier, setBundleIdentifier] = React.useState('com.example.xratchapp');
    const [deploymentTarget, setDeploymentTarget] = React.useState('17.0');
    const [status, setStatus] = React.useState('');
    const [working, setWorking] = React.useState(false);
    const project = React.useMemo(() => buildXcodeProjectFiles({ast, appName, bundleIdentifier, deploymentTarget, blockDiagnostics}), [ast, appName, bundleIdentifier, deploymentTarget, blockDiagnostics]);
    const errors = project.diagnostics.filter(item => item.severity === 'error');
    const exportProject = async () => {
        setWorking(true);
        setStatus('Generating project files and ZIP…');
        try {
            const result = await createXcodeProjectZip({ast, appName, bundleIdentifier, deploymentTarget, blockDiagnostics});
            if (!result.zip) {
                setStatus('Export stopped: fix the structural validation errors below.');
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
            setStatus(`Exported ${Object.keys(result.files).length} project files. No build, signing, or IPA generation was performed.`);
        } catch (error) {
            setStatus(`Export failed: ${error?.message || 'Unexpected packaging error.'}`);
        } finally {
            setWorking(false);
        }
    };
    return <section className={styles.xcodeExportPanel}>
        <header className={styles.uiPanelHeader}>
            <div><strong>Xcode Project Export</strong><span>Creates a native SwiftUI project ZIP for opening in Xcode on macOS.</span></div>
        </header>
        <div className={styles.exportSettings}>
            <label>Product name<input value={appName} onChange={event => setAppName(event.target.value)} /></label>
            <label>Bundle identifier<input value={bundleIdentifier} onChange={event => setBundleIdentifier(event.target.value)} /></label>
            <label>iOS deployment target<select value={deploymentTarget} onChange={event => setDeploymentTarget(event.target.value)}>{['16.0', '17.0', '18.0'].map(version => <option key={version}>{version}</option>)}</select></label>
        </div>
        <div className={styles.exportChecklist}>
            <strong>Structure validation (no compilation)</strong>
            <div>{Object.keys(project.files).map(path => <span key={path}>✓ {path}</span>)}</div>
            {errors.length > 0 && <div className={styles.exportErrors} role="alert">{errors.map((item, index) => <p key={`${item.path}-${index}`}>{item.path}: {item.message}</p>)}</div>}
            {project.diagnostics.filter(item => item.severity !== 'error').map((item, index) => <p className={styles.exportWarning} key={`${item.path || item.opcode}-${index}`}>{item.path || item.opcode}: {item.message}</p>)}
        </div>
        <button className={styles.exportButton} type="button" disabled={working || errors.length > 0} onClick={exportProject}>{working ? 'Preparing ZIP…' : 'Export Xcode project ZIP'}</button>
        {status && <p className={styles.exportStatus} role="status">{status}</p>}
        <p className={styles.uiApproxNote}>Xratch does not run Swift compilation, Xcode build, code signing, IPA generation, installation, or distribution. Open the exported project in Xcode and build it yourself.</p>
    </section>;
};

export default XcodeExportTab;
