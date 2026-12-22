/* eslint-disable react/jsx-no-literals -- Static simulator chrome and control labels. */
import React from 'react';
import {useUIProject} from '../lib/ui-project-context.jsx';
import styles from '../components/gui/gui.css';

const isContainer = type => ['VStack', 'HStack', 'ZStack', 'List', 'ScrollView', 'NavigationStack', 'TabView'].includes(type);
const PreviewNode = ({node, values, setValues, onAction}) => {
    const p = node.props || {};
    const children = (node.children || []).map(child => <PreviewNode key={child.id} node={child} values={values} setValues={setValues} onAction={onAction} />);
    switch (node.type) {
    case 'VStack': return <div className={styles.previewVStack} style={{gap: `${Number(p.spacing) || 0}px`, alignItems: p.alignment === 'leading' ? 'flex-start' : p.alignment === 'trailing' ? 'flex-end' : 'center'}}>{children}</div>;
    case 'HStack': return <div className={styles.previewHStack} style={{gap: `${Number(p.spacing) || 0}px`}}>{children}</div>;
    case 'ZStack': return <div className={styles.previewZStack}>{children.map((child, index) => <div key={index} className={styles.previewZLayer}>{child}</div>)}</div>;
    case 'Text': return <div className={styles.previewText} style={{fontSize: `${Number(p.fontSize) || 17}px`, fontWeight: p.weight || '400', textAlign: p.alignment === 'center' ? 'center' : p.alignment === 'trailing' ? 'right' : 'left'}}>{p.text || 'Text'}</div>;
    case 'Button': return <button className={`${styles.previewButton} ${p.style === 'plain' ? styles.previewPlain : p.style === 'bordered' ? styles.previewBordered : ''}`} onClick={() => onAction(p.title || 'Button')}>{p.title || 'Button'}</button>;
    case 'Image': return <div className={styles.previewImage} aria-label={`Image ${p.systemName || 'star'}`}>✦<small>{p.systemName || 'star'}</small></div>;
    case 'TextField': return <label className={styles.previewInputLabel}>{p.label || ''}<input placeholder={p.placeholder || 'Enter text'} value={values[node.id] || ''} onChange={event => setValues(previous => ({...previous, [node.id]: event.target.value}))} /></label>;
    case 'Toggle': return <label className={styles.previewToggle}><span>{p.title || 'Toggle'}</span><input type="checkbox" checked={values[node.id] ?? Boolean(p.isOn)} onChange={event => setValues(previous => ({...previous, [node.id]: event.target.checked}))} /><i /></label>;
    case 'Slider': {
        const min = Number(p.minimum) || 0;
        const max = Number(p.maximum) > min ? Number(p.maximum) : min + 100;
        const value = values[node.id] ?? Math.min(max, Math.max(min, Number(p.value) || min));
        return <label className={styles.previewSlider}><span>{p.title || 'Value'} <b>{value}</b></span><input type="range" min={min} max={max} value={value} onChange={event => setValues(previous => ({...previous, [node.id]: Number(event.target.value)}))} /></label>;
    }
    case 'List': return <div className={styles.previewList}>{children.map((child, index) => <div key={index}>{child}</div>)}</div>;
    case 'ScrollView': return <div className={styles.previewScroll}>{children}</div>;
    case 'NavigationStack': return <div className={styles.previewNavigation}><div className={styles.previewNavTitle}>{p.title || 'Home'}</div>{children}</div>;
    case 'TabView': return <div className={styles.previewTabView}><div className={styles.previewTabContent}>{children.map((child, index) => <div key={index} style={{display: index === (values[`tab:${node.id}`] || 0) ? 'block' : 'none'}}>{child}</div>)}</div><nav>{(node.children || []).map((child, index) => <button type="button" key={child.id} className={(values[`tab:${node.id}`] || 0) === index ? styles.previewTabActive : ''} onClick={() => setValues(previous => ({...previous, [`tab:${node.id}`]: index}))}>{child.props?.tabTitle || child.props?.title || child.type}</button>)}</nav></div>;
    case 'Spacer': return <div style={{minHeight: `${Number(p.minLength) || 0}px`, flex: 1}} />;
    case 'Divider': return <hr className={styles.previewDivider} />;
    default: return <div className={styles.previewUnknown}>{isContainer(node.type) ? children : `Unsupported: ${node.type}`}</div>;
    }
};

const IOSPreviewTab = () => {
    const {ast, uiBlocksPresent, blockDiagnostics} = useUIProject();
    const [device, setDevice] = React.useState('iphone');
    const [appearance, setAppearance] = React.useState('light');
    const [values, setValues] = React.useState({});
    const [notice, setNotice] = React.useState('');
    const action = title => {
        setNotice(`${title} tapped`);
        window.setTimeout(() => setNotice(''), 1800);
    };
    return <section className={styles.iosPreviewPanel}>
        <header className={styles.uiPanelHeader}>
            <div><strong>iOS Light Simulator</strong><span>HTML/CSS rendering of the shared UI AST — not native SwiftUI.</span></div>
            <div className={styles.previewControls}>
                <label>Device <select value={device} onChange={event => setDevice(event.target.value)}><option value="iphone">iPhone</option><option value="ipad">iPad</option></select></label>
                <label>Appearance <select value={appearance} onChange={event => setAppearance(event.target.value)}><option value="light">Light</option><option value="dark">Dark</option></select></label>
            </div>
        </header>
        {uiBlocksPresent && <p className={styles.uiNotice}>Rendering UI components read from the Scratch block workspace.</p>}
        {blockDiagnostics.map((item, index) => <p className={styles.uiNotice} key={`${item.opcode}-${index}`}>{item.message}</p>)}
        <div className={styles.deviceCanvas}>
            <div className={`${styles.deviceFrame} ${device === 'ipad' ? styles.ipadFrame : styles.iphoneFrame} ${appearance === 'dark' ? styles.deviceDark : ''}`}>
                <div className={styles.deviceStatusBar}><span>9:41</span><span>●●●  Wi-Fi  100%</span></div>
                <main className={styles.deviceSafeArea}><PreviewNode node={ast} values={values} setValues={setValues} onAction={action} /></main>
                <div className={styles.deviceHomeIndicator}><i /></div>
                {notice && <div className={styles.previewToast} role="status">{notice}</div>}
            </div>
        </div>
        <footer className={styles.previewFootnote}>Preview is approximate: native SwiftUI typography, accessibility behavior, system controls, and layout measurement can differ.</footer>
    </section>;
};

export default IOSPreviewTab;
