/* eslint-disable react/jsx-no-literals -- Static studio chrome and control labels. */
import React from 'react';
import classNames from 'classnames';
import {
    canAcceptChild,
    componentTypes,
    containerTypes,
    createUINode,
    findNodeById,
    findParentAndIndex,
    insertNodeRelative,
    isDescendant,
    moveNodeRelative
} from '../../swift-codegen/src/ui-ast.js';
import {generateSwiftFromUIAst} from '../../swift-codegen/src/ui-codegen.js';
import {getSimulatorDevice, SIMULATOR_DEVICES, useUIProject} from '../lib/ui-project-context.jsx';
import GlassSurface from '../components/glass-surface/glass-surface.jsx';
import styles from '../components/gui/gui.css';

const DRAG_MIME_COMPONENT = 'application/x-xratch-component';
const DRAG_MIME_NODE = 'application/x-xratch-node';

const QUICK_PALETTE = ['VStack', 'HStack', 'Text', 'Button', 'TextField', 'Toggle', 'Image', 'Slider', 'Spacer', 'Divider'];

const getDropAxis = parentType => (parentType === 'HStack' ? 'horizontal' : 'vertical');

const computeDropPosition = (event, node, parentNode, sourceInfo) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const isContainer = containerTypes.has(node.type);
    const axis = parentNode ? getDropAxis(parentNode.type) : 'vertical';
    const relX = rect.width ? (event.clientX - rect.left) / rect.width : 0.5;
    const relY = rect.height ? (event.clientY - rect.top) / rect.height : 0.5;
    const ratio = axis === 'horizontal' ? relX : relY;

    let position;
    if (!parentNode) {
        position = 'inside';
    } else if (isContainer) {
        if (ratio < 0.25) position = 'before';
        else if (ratio > 0.75) position = 'after';
        else position = 'inside';
    } else {
        position = ratio < 0.5 ? 'before' : 'after';
    }

    const destinationParent = position === 'inside' || !parentNode ? node : parentNode;
    if (sourceInfo?.kind === 'node') {
        if (sourceInfo.id === node.id && position !== 'inside') {
            return {position, valid: false, reason: '자기 자신 위치로는 이동할 수 없습니다.'};
        }
        if (sourceInfo.id === destinationParent.id) {
            return {position, valid: false, reason: '자기 자신 내부로 이동할 수 없습니다.'};
        }
    }
    if (sourceInfo?.type) {
        const rule = canAcceptChild(destinationParent.type, sourceInfo.type);
        if (!rule.allowed) {
            return {position, valid: false, reason: rule.reason};
        }
        return {position, valid: true, warning: rule.warning, axis};
    }
    return {position, valid: true, axis};
};

const StudioNode = ({
    node,
    parentNode,
    ast,
    selectedId,
    onSelect,
    studioMode,
    values,
    setValues,
    onAction,
    dragSource,
    setDragSource,
    dropTarget,
    setDropTarget,
    onPerformDrop
}) => {
    const p = node.props || {};
    const isDesign = studioMode === 'design';
    const isSelected = isDesign && selectedId === node.id;
    const isRoot = node.id === ast.id;
    const isContainer = containerTypes.has(node.type);
    const parentAxis = parentNode ? getDropAxis(parentNode.type) : 'vertical';
    const currentDrop = dropTarget && dropTarget.nodeId === node.id ? dropTarget : null;

    const handleDragStart = event => {
        if (!isDesign || isRoot) {
            event.preventDefault();
            return;
        }
        event.stopPropagation();
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData(DRAG_MIME_NODE, JSON.stringify({id: node.id, type: node.type}));
        event.dataTransfer.setData('text/plain', node.type);
        setDragSource({kind: 'node', id: node.id, type: node.type});
    };

    const handleDragEnd = () => {
        setDragSource(null);
        setDropTarget(null);
    };

    const handleDragOver = event => {
        if (!isDesign) return;
        event.preventDefault();
        event.stopPropagation();
        const active = dragSource || null;
        const next = computeDropPosition(event, node, parentNode, active);
        if (active?.kind === 'node' && isDescendant(ast, active.id, node.id)) {
            next.valid = false;
            next.reason = '상위 컨테이너를 자기 하위 요소 안으로 이동할 수 없습니다.';
        }
        setDropTarget({nodeId: node.id, ...next});
    };

    const handleDragLeave = event => {
        if (!isDesign) return;
        event.stopPropagation();
        if (event.currentTarget === event.target && dropTarget?.nodeId === node.id) {
            setDropTarget(null);
        }
    };

    const handleDrop = event => {
        if (!isDesign) return;
        event.preventDefault();
        event.stopPropagation();
        const nodePayload = event.dataTransfer.getData(DRAG_MIME_NODE);
        const componentPayload = event.dataTransfer.getData(DRAG_MIME_COMPONENT);
        let source = dragSource;
        if (nodePayload) {
            try {
                const parsed = JSON.parse(nodePayload);
                source = {kind: 'node', id: parsed.id, type: parsed.type};
            } catch (error) { /* ignore malformed payload */ }
        } else if (componentPayload && componentTypes.includes(componentPayload)) {
            source = {kind: 'component', type: componentPayload};
        }
        const computed = computeDropPosition(event, node, parentNode, source);
        if (source?.kind === 'node' && isDescendant(ast, source.id, node.id)) {
            computed.valid = false;
            computed.reason = '상위 컨테이너를 자기 하위 요소 안으로 이동할 수 없습니다.';
        }
        setDragSource(null);
        setDropTarget(null);
        if (source) {
            onPerformDrop(source, node.id, computed.position);
        }
    };

    const handleClick = event => {
        if (!isDesign) return;
        event.stopPropagation();
        onSelect(node.id);
    };

    const children = (node.children || []).map(child => (
        <StudioNode
            key={child.id}
            node={child}
            parentNode={node}
            ast={ast}
            selectedId={selectedId}
            onSelect={onSelect}
            studioMode={studioMode}
            values={values}
            setValues={setValues}
            onAction={onAction}
            dragSource={dragSource}
            setDragSource={setDragSource}
            dropTarget={dropTarget}
            setDropTarget={setDropTarget}
            onPerformDrop={onPerformDrop}
        />
    ));

    let content = null;
    switch (node.type) {
    case 'VStack':
        content = (
            <div
                className={styles.previewVStack}
                style={{
                    gap: `${Number(p.spacing) || 0}px`,
                    alignItems: p.alignment === 'leading' ? 'flex-start' : p.alignment === 'trailing' ? 'flex-end' : 'center'
                }}
            >
                {children.length ? children : (isDesign ? <div className={styles.studioEmptySlot}>{'VStack에 요소 놓기'}</div> : null)}
            </div>
        );
        break;
    case 'HStack':
        content = (
            <div className={styles.previewHStack} style={{gap: `${Number(p.spacing) || 0}px`}}>
                {children.length ? children : (isDesign ? <div className={styles.studioEmptySlot}>{'HStack에 놓기'}</div> : null)}
            </div>
        );
        break;
    case 'ZStack':
        content = (
            <div className={styles.previewZStack}>
                {children.length ? children.map((child, index) => <div key={index} className={styles.previewZLayer}>{child}</div>) : (isDesign ? <div className={styles.studioEmptySlot}>{'ZStack'}</div> : null)}
            </div>
        );
        break;
    case 'Text':
        content = (
            <div
                className={styles.previewText}
                style={{
                    fontSize: `${Number(p.fontSize) || 17}px`,
                    fontWeight: p.weight || '400',
                    textAlign: p.alignment === 'center' ? 'center' : p.alignment === 'trailing' ? 'right' : 'left'
                }}
            >
                {p.text || 'Text'}
            </div>
        );
        break;
    case 'Button':
        content = (
            <button
                type="button"
                className={`${styles.previewButton} ${p.style === 'plain' ? styles.previewPlain : p.style === 'bordered' ? styles.previewBordered : ''}`}
                onClick={event => {
                    if (isDesign) {
                        handleClick(event);
                    } else {
                        onAction(p.title || 'Button');
                    }
                }}
            >
                {p.title || 'Button'}
            </button>
        );
        break;
    case 'Image':
        content = (
            <div className={styles.previewImage} aria-label={`Image ${p.systemName || 'star'}`}>
                {'✦'}<small>{p.systemName || 'star'}</small>
            </div>
        );
        break;
    case 'TextField':
        content = (
            <label className={styles.previewInputLabel}>
                {p.label || ''}
                <input
                    placeholder={p.placeholder || 'Enter text'}
                    value={values[node.id] || ''}
                    readOnly={isDesign}
                    onChange={event => setValues(previous => ({...previous, [node.id]: event.target.value}))}
                />
            </label>
        );
        break;
    case 'Toggle':
        content = (
            <label className={styles.previewToggle}>
                <span>{p.title || 'Toggle'}</span>
                <input
                    type="checkbox"
                    checked={values[node.id] ?? Boolean(p.isOn)}
                    disabled={isDesign}
                    onChange={event => setValues(previous => ({...previous, [node.id]: event.target.checked}))}
                />
                <i />
            </label>
        );
        break;
    case 'Slider': {
        const min = Number(p.minimum) || 0;
        const max = Number(p.maximum) > min ? Number(p.maximum) : min + 100;
        const value = values[node.id] ?? Math.min(max, Math.max(min, Number(p.value) || min));
        content = (
            <label className={styles.previewSlider}>
                <span>{p.title || 'Value'} <b>{value}</b></span>
                <input
                    type="range"
                    min={min}
                    max={max}
                    value={value}
                    disabled={isDesign}
                    onChange={event => setValues(previous => ({...previous, [node.id]: Number(event.target.value)}))}
                />
            </label>
        );
        break;
    }
    case 'List':
        content = (
            <div className={styles.previewList}>
                {children.length ? children.map((child, index) => <div key={index}>{child}</div>) : (isDesign ? <div className={styles.studioEmptySlot}>{'List 항목 놓기'}</div> : null)}
            </div>
        );
        break;
    case 'ScrollView':
        content = (
            <div className={styles.previewScroll}>
                {children.length ? children : (isDesign ? <div className={styles.studioEmptySlot}>{'ScrollView에 놓기'}</div> : null)}
            </div>
        );
        break;
    case 'NavigationStack':
        content = (
            <div className={styles.previewNavigation}>
                <div className={styles.previewNavTitle}>{p.title || 'Home'}</div>
                {children.length ? children : (isDesign ? <div className={styles.studioEmptySlot}>{'NavigationStack에 놓기'}</div> : null)}
            </div>
        );
        break;
    case 'TabView': {
        const activeTab = values[`tab:${node.id}`] || 0;
        content = (
            <div className={styles.previewTabView}>
                <div className={styles.previewTabContent}>
                    {children.map((child, index) => (
                        <div key={index} style={{display: index === activeTab ? 'block' : 'none'}}>{child}</div>
                    ))}
                </div>
                <nav>
                    {(node.children || []).map((child, index) => (
                        <button
                            type="button"
                            key={child.id}
                            className={activeTab === index ? styles.previewTabActive : ''}
                            onClick={event => {
                                if (!isDesign) event.stopPropagation();
                                setValues(previous => ({...previous, [`tab:${node.id}`]: index}));
                            }}
                        >
                            {child.props?.tabTitle || child.props?.title || child.type}
                        </button>
                    ))}
                </nav>
            </div>
        );
        break;
    }
    case 'Spacer':
        content = (
            <div className={isDesign ? styles.studioSpacer : ''} style={{minHeight: `${Number(p.minLength) || 8}px`, flex: 1}}>
                {isDesign ? <small>{'Spacer'}</small> : null}
            </div>
        );
        break;
    case 'Divider':
        content = <hr className={styles.previewDivider} />;
        break;
    default:
        content = <div className={styles.previewUnknown}>{`Unsupported: ${node.type}`}</div>;
    }

    if (!isDesign) return content;

    const snapClass = currentDrop ? (
        !currentDrop.valid
            ? styles.studioDropInvalid
            : currentDrop.position === 'inside'
                ? styles.studioDropInside
                : currentDrop.position === 'before'
                    ? (parentAxis === 'horizontal' ? styles.studioDropBeforeH : styles.studioDropBeforeV)
                    : (parentAxis === 'horizontal' ? styles.studioDropAfterH : styles.studioDropAfterV)
    ) : '';

    return (
        <div
            className={classNames(
                styles.studioNode,
                isContainer && styles.studioContainerNode,
                isSelected && styles.studioNodeSelected,
                dragSource?.kind === 'node' && dragSource.id === node.id && styles.studioNodeDragging,
                snapClass
            )}
            draggable={!isRoot}
            onClick={handleClick}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            title={currentDrop && !currentDrop.valid ? currentDrop.reason : `${node.type} (드래그하여 스냅 이동)`}
        >
            {isSelected ? <span className={styles.studioNodeBadge}>{node.type}</span> : null}
            {currentDrop && !currentDrop.valid ? (
                <span className={styles.studioInvalidBadge}>{currentDrop.reason}</span>
            ) : null}
            {content}
        </div>
    );
};

const UIStageStudio = () => {
    const {
        ast,
        setAst,
        selectedId,
        setSelectedId,
        deviceId,
        setDeviceId,
        appearance,
        setAppearance,
        studioMode,
        setStudioMode,
        lastPlacementNotice,
        setLastPlacementNotice,
        blockDiagnostics,
        uiBlocksPresent
    } = useUIProject();

    const [values, setValues] = React.useState({});
    const [notice, setNotice] = React.useState('');
    const [glassRendering, setGlassRendering] = React.useState(false);
    const [dragSource, setDragSource] = React.useState(null);
    const [dropTarget, setDropTarget] = React.useState(null);

    const device = getSimulatorDevice(deviceId);
    const swiftResult = React.useMemo(() => generateSwiftFromUIAst(ast), [ast]);
    const swiftLineCount = swiftResult.code ? swiftResult.code.split('\n').length : 0;

    const showToast = message => {
        setNotice(message);
        window.setTimeout(() => setNotice(''), 1800);
    };

    const flashNotice = (type, message) => {
        setLastPlacementNotice({type, message, at: Date.now()});
        window.setTimeout(() => {
            setLastPlacementNotice(prev => (prev && Date.now() - prev.at >= 2900 ? null : prev));
        }, 3000);
    };

    const performDrop = (source, targetId, position) => {
        if (source.kind === 'component') {
            const newNode = createUINode(source.type);
            if (!newNode) return;
            const res = insertNodeRelative(ast, targetId, position, newNode);
            if (!res.inserted) {
                flashNotice('error', res.error);
                return;
            }
            setAst(res.ast);
            setSelectedId(newNode.id);
            flashNotice(
                res.warning ? 'warning' : 'success',
                res.warning || `${source.type} 배치 완료 · Swift 코드 및 블록 반영됨`
            );
        } else if (source.kind === 'node') {
            const res = moveNodeRelative(ast, source.id, targetId, position);
            if (!res.moved) {
                flashNotice('error', res.error);
                return;
            }
            setAst(res.ast);
            setSelectedId(source.id);
            flashNotice(
                res.warning ? 'warning' : 'success',
                res.warning || `${source.type} 스냅 이동 완료 · Swift 코드 및 블록 반영됨`
            );
        }
    };

    const handleQuickAdd = type => {
        const newNode = createUINode(type);
        if (!newNode) return;
        const selectedNode = findNodeById(ast, selectedId);
        const targetId = selectedNode && containerTypes.has(selectedNode.type) ? selectedNode.id : ast.id;
        const res = insertNodeRelative(ast, targetId, 'inside', newNode);
        if (!res.inserted) {
            const parentInfo = selectedNode ? findParentAndIndex(ast, selectedNode.id) : null;
            if (parentInfo?.parent) {
                const siblingRes = insertNodeRelative(ast, selectedNode.id, 'after', newNode);
                if (siblingRes.inserted) {
                    setAst(siblingRes.ast);
                    setSelectedId(newNode.id);
                    flashNotice('success', `${type} 추가 완료 · Swift 코드 및 블록 반영됨`);
                    return;
                }
            }
            flashNotice('error', res.error);
            return;
        }
        setAst(res.ast);
        setSelectedId(newNode.id);
        flashNotice(res.warning ? 'warning' : 'success', res.warning || `${type} 추가 완료 · Swift 코드 및 블록 반영됨`);
    };

    const isLandscape = device.width > device.height;
    const hasIsland = device.kind === 'iphone';
    const frameWidth = isLandscape ? 'min(100%, 440px)' : (device.kind === 'ipad' ? 'min(100%, 340px)' : 'min(100%, 260px)');

    return (
        <GlassSurface
            as="section"
            blur={20}
            borderRadius={16}
            className={styles.uiStageStudio}
            opacity={0.22}
            aria-label="UI Designer and Simulator Stage"
        >
            <header className={styles.uiStageHeader}>
                <div className={styles.studioModeToggle} role="group" aria-label="Studio mode">
                    <button
                        type="button"
                        className={studioMode === 'design' ? styles.studioModeActive : ''}
                        onClick={() => setStudioMode('design')}
                    >
                        {'디자인'}
                    </button>
                    <button
                        type="button"
                        className={studioMode === 'interact' ? styles.studioModeActive : ''}
                        onClick={() => setStudioMode('interact')}
                    >
                        {'프리뷰'}
                    </button>
                </div>
                <div className={styles.uiStageControls}>
                    <select
                        aria-label="Simulator device"
                        value={deviceId}
                        onChange={event => setDeviceId(event.target.value)}
                    >
                        {SIMULATOR_DEVICES.map(item => (
                            <option key={item.id} value={item.id}>{item.label}</option>
                        ))}
                    </select>
                    <button
                        type="button"
                        className={glassRendering ? styles.studioToggleActive : ''}
                        title="미리보기 전용 유리 렌더링 전환"
                        aria-pressed={glassRendering}
                        onClick={() => setGlassRendering(prev => !prev)}
                    >
                        {'Glass'}
                    </button>
                    <button
                        type="button"
                        title="라이트 / 다크 모드 전환"
                        onClick={() => setAppearance(prev => (prev === 'light' ? 'dark' : 'light'))}
                    >
                        {appearance === 'light' ? '☀' : '☾'}
                    </button>
                </div>
            </header>

            <div className={styles.uiStageCanvas}>
                <div
                    className={classNames(
                        styles.deviceFrame,
                        styles.studioDeviceFrame,
                        hasIsland && styles.studioIslandFrame,
                        device.kind === 'ipad' && styles.studioIpadFrame,
                        device.kind === 'iphone-se' && styles.studioIphoneSeFrame,
                        appearance === 'dark' && styles.deviceDark,
                        glassRendering && styles.studioGlassFrame
                    )}
                    style={{
                        aspectRatio: `${device.width} / ${device.height}`,
                        width: frameWidth
                    }}
                >
                    <div className={styles.studioDeviceScreen}>
                        <div className={styles.deviceStatusBar}>
                            <span>{'9:41'}</span>
                            <span className={styles.studioDeviceRatio}>{`${device.width}×${device.height}`}</span>
                        </div>
                        <main className={classNames(styles.deviceSafeArea, glassRendering && styles.studioGlassSurface)}>
                            <StudioNode
                                node={ast}
                                parentNode={null}
                                ast={ast}
                                selectedId={selectedId}
                                onSelect={setSelectedId}
                                studioMode={studioMode}
                                values={values}
                                setValues={setValues}
                                onAction={title => showToast(`${title} 탭됨`)}
                                dragSource={dragSource}
                                setDragSource={setDragSource}
                                dropTarget={dropTarget}
                                setDropTarget={setDropTarget}
                                onPerformDrop={performDrop}
                            />
                        </main>
                        <div className={styles.deviceHomeIndicator}><i /></div>
                        {notice ? <div className={styles.previewToast} role="status">{notice}</div> : null}
                    </div>
                </div>
            </div>

            {studioMode === 'design' ? (
                <div className={styles.studioQuickPalette} aria-label="Draggable UI components">
                    {QUICK_PALETTE.map(type => (
                        <button
                            key={type}
                            type="button"
                            draggable
                            className={styles.studioPaletteChip}
                            title={`${type}을(를) 시뮬레이터로 드래그하거나 클릭해 추가`}
                            onClick={() => handleQuickAdd(type)}
                            onDragStart={event => {
                                event.dataTransfer.effectAllowed = 'copy';
                                event.dataTransfer.setData(DRAG_MIME_COMPONENT, type);
                                event.dataTransfer.setData('text/plain', type);
                                setDragSource({kind: 'component', type});
                            }}
                            onDragEnd={() => {
                                setDragSource(null);
                                setDropTarget(null);
                            }}
                        >
                            {type}
                        </button>
                    ))}
                </div>
            ) : null}

            <footer className={styles.uiStageFooter}>
                {lastPlacementNotice ? (
                    <span
                        className={classNames(
                            styles.studioNoticeText,
                            lastPlacementNotice.type === 'error' && styles.studioNoticeError,
                            lastPlacementNotice.type === 'warning' && styles.studioNoticeWarning
                        )}
                        role="status"
                    >
                        {lastPlacementNotice.message}
                    </span>
                ) : (
                    <span>
                        {`${uiBlocksPresent ? '블록·코드 동기화됨' : '디자인 모드'} · SwiftUI ${swiftLineCount}줄`}
                        {glassRendering ? ' · 유리 프리뷰' : ''}
                        {blockDiagnostics.length ? ` · 경고 ${blockDiagnostics.length}` : ''}
                    </span>
                )}
            </footer>
        </GlassSurface>
    );
};

export default UIStageStudio;
