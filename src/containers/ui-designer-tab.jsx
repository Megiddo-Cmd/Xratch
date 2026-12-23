/* eslint-disable react/jsx-no-literals -- Static labels for the editor controls. */
import React from 'react';
import {
    canAcceptChild,
    componentTypes,
    containerTypes,
    createUINode,
    findNodeById,
    insertNodeRelative,
    isDescendant,
    moveNodeRelative,
    moveSibling,
    removeNodeById,
    updateNodeProps
} from '../../swift-codegen/src/ui-ast.js';
import {generateSwiftFromUIAst} from '../../swift-codegen/src/ui-codegen.js';
import {useUIProject} from '../lib/ui-project-context.jsx';
import styles from '../components/gui/gui.css';

const DRAG_MIME_COMPONENT = 'application/x-xratch-component';
const DRAG_MIME_NODE = 'application/x-xratch-node';

const inlineFieldKeyFor = type => {
    if (type === 'Text') return 'text';
    if (type === 'NavigationStack') return 'title';
    if (type === 'TabView') return 'tabTitle';
    if (type === 'Button' || type === 'Toggle') return 'title';
    if (type === 'TextField') return 'placeholder';
    if (type === 'Image') return 'systemName';
    return null;
};

const Tree = ({
    node,
    ast,
    selectedId,
    onSelect,
    onInlineUpdate,
    onRemove,
    onDropAction
}) => {
    const [dropHint, setDropHint] = React.useState(null);
    const isRoot = node.id === ast.id;
    const isContainer = containerTypes.has(node.type);
    const inlineKey = inlineFieldKeyFor(node.type);

    const handleDragStart = event => {
        if (isRoot) {
            event.preventDefault();
            return;
        }
        event.stopPropagation();
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData(DRAG_MIME_NODE, JSON.stringify({id: node.id, type: node.type}));
        event.dataTransfer.setData('text/plain', node.type);
    };

    const handleDragOver = event => {
        event.preventDefault();
        event.stopPropagation();
        const rect = event.currentTarget.getBoundingClientRect();
        const relY = rect.height ? (event.clientY - rect.top) / rect.height : 0.5;
        const pos = isRoot ? 'inside' : (isContainer
            ? (relY < 0.25 ? 'before' : (relY > 0.75 ? 'after' : 'inside'))
            : (relY < 0.5 ? 'before' : 'after'));
        setDropHint(pos);
    };

    const handleDrop = event => {
        event.preventDefault();
        event.stopPropagation();
        const pos = dropHint || (isContainer ? 'inside' : 'after');
        setDropHint(null);
        const nodePayload = event.dataTransfer.getData(DRAG_MIME_NODE);
        const componentPayload = event.dataTransfer.getData(DRAG_MIME_COMPONENT);
        if (nodePayload) {
            try {
                const parsed = JSON.parse(nodePayload);
                onDropAction({kind: 'node', id: parsed.id, type: parsed.type}, node.id, pos);
            } catch (error) { /* ignore malformed payload */ }
        } else if (componentPayload && componentTypes.includes(componentPayload)) {
            onDropAction({kind: 'component', type: componentPayload}, node.id, pos);
        }
    };

    const nodeCardClass = [
        styles.cinderTreeCard,
        isContainer ? styles.cinderContainerCard : styles.cinderLeafCard,
        selectedId === node.id ? styles.cinderTreeCardSelected : '',
        dropHint === 'inside' ? styles.studioTreeDropInside : '',
        dropHint === 'before' ? styles.studioTreeDropBefore : '',
        dropHint === 'after' ? styles.studioTreeDropAfter : ''
    ].filter(Boolean).join(' ');

    return (
        <div
            className={nodeCardClass}
            onDragOver={handleDragOver}
            onDragLeave={event => {
                if (event.currentTarget === event.target) setDropHint(null);
            }}
            onDrop={handleDrop}
        >
            <div
                className={[styles.cinderNodeHeader, isRoot ? styles.cinderRootHeader : ''].filter(Boolean).join(' ')}
                draggable={!isRoot}
                onClick={event => {
                    event.stopPropagation();
                    onSelect(node.id);
                }}
                onDragStart={handleDragStart}
            >
                {!isRoot ? <span className={styles.cinderPaletteHandle} aria-hidden="true">{'⋮⋮'}</span> : null}
                <span className={styles.cinderNodeType}>{node.type}</span>
                {inlineKey ? (
                    <input
                        aria-label={`${node.type} ${inlineKey}`}
                        className={styles.cinderInlineInput}
                        maxLength={120}
                        value={node.props?.[inlineKey] ?? ''}
                        draggable={false}
                        onClick={event => {
                            event.stopPropagation();
                            onSelect(node.id);
                        }}
                        onDragStart={event => event.stopPropagation()}
                        onChange={event => onInlineUpdate(node.id, {[inlineKey]: event.target.value})}
                    />
                ) : null}
                {isRoot ? (
                    <span className={styles.cinderRootBadge}>{'root'}</span>
                ) : (
                    <button
                        type="button"
                        aria-label={`${node.type} 삭제`}
                        className={styles.cinderRemoveButton}
                        onClick={event => {
                            event.stopPropagation();
                            onRemove(node.id);
                        }}
                        onDragStart={event => event.stopPropagation()}
                    >
                        {'×'}
                    </button>
                )}
            </div>
            {isContainer ? (
                <div className={styles.cinderNodeChildren}>
                    {(node.children || []).map(child => (
                        <Tree
                            key={child.id}
                            node={child}
                            ast={ast}
                            selectedId={selectedId}
                            onSelect={onSelect}
                            onInlineUpdate={onInlineUpdate}
                            onRemove={onRemove}
                            onDropAction={onDropAction}
                        />
                    ))}
                    <div
                        className={styles.cinderDropHint}
                        onDragOver={event => {
                            event.preventDefault();
                            event.stopPropagation();
                            setDropHint('inside');
                        }}
                        onDrop={event => {
                            event.preventDefault();
                            event.stopPropagation();
                            setDropHint(null);
                            const nodePayload = event.dataTransfer.getData(DRAG_MIME_NODE);
                            const componentPayload = event.dataTransfer.getData(DRAG_MIME_COMPONENT);
                            if (nodePayload) {
                                try {
                                    const parsed = JSON.parse(nodePayload);
                                    onDropAction({kind: 'node', id: parsed.id, type: parsed.type}, node.id, 'inside');
                                } catch (error) { /* ignore malformed payload */ }
                            } else if (componentPayload && componentTypes.includes(componentPayload)) {
                                onDropAction({kind: 'component', type: componentPayload}, node.id, 'inside');
                            }
                        }}
                    >
                        {`${node.type} 안에 요소 놓기`}
                    </div>
                </div>
            ) : null}
        </div>
    );
};

const Field = ({label, value, onChange, type = 'text', options}) => (
    <label className={styles.uiField}>
        {label}
        {options ? (
            <select value={value ?? options[0].value} onChange={event => onChange(event.target.value)}>
                {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
        ) : type === 'checkbox' ? (
            <input type="checkbox" checked={Boolean(value)} onChange={event => onChange(event.target.checked)} />
        ) : (
            <input
                type={type}
                value={value ?? ''}
                onChange={event => onChange(type === 'number' ? Number(event.target.value) : event.target.value)}
            />
        )}
    </label>
);

const Inspector = ({node, update}) => {
    if (!node) return <p className={styles.uiHint}>{'계층 또는 시뮬레이터에서 요소를 선택하세요.'}</p>;
    const field = (label, key, options, type = 'text') => (
        <Field key={key} label={label} type={type} value={node.props[key]} options={options} onChange={value => update({[key]: value})} />
    );
    return (
        <div className={styles.uiInspector}>
            <strong>{`${node.type} 속성`}</strong>
            {['Text', 'Button', 'Toggle', 'NavigationStack', 'TabView'].includes(node.type) && field(
                node.type === 'Text' ? '텍스트' : '제목',
                node.type === 'Text' ? 'text' : (node.type === 'NavigationStack' ? 'title' : (node.type === 'TabView' ? 'tabTitle' : 'title'))
            )}
            {node.type === 'Image' && field('SF Symbol', 'systemName')}
            {node.type === 'TextField' && field('Placeholder', 'placeholder')}
            {['VStack', 'HStack'].includes(node.type) && field('간격 (Spacing)', 'spacing', null, 'number')}
            {node.type === 'VStack' && field('정렬 (Alignment)', 'alignment', [
                {value: 'leading', label: 'Leading'},
                {value: 'center', label: 'Center'},
                {value: 'trailing', label: 'Trailing'}
            ])}
            {node.type === 'Text' && (
                <>
                    {field('폰트 크기', 'fontSize', null, 'number')}
                    {field('굵기', 'weight', [
                        {value: 'regular', label: 'Regular'},
                        {value: 'medium', label: 'Medium'},
                        {value: 'semibold', label: 'Semibold'},
                        {value: 'bold', label: 'Bold'}
                    ])}
                    {field('정렬', 'alignment', [
                        {value: 'leading', label: 'Leading'},
                        {value: 'center', label: 'Center'},
                        {value: 'trailing', label: 'Trailing'}
                    ])}
                </>
            )}
            {node.type === 'Button' && field('스타일', 'style', [
                {value: 'prominent', label: 'Prominent'},
                {value: 'bordered', label: 'Bordered'},
                {value: 'plain', label: 'Plain'}
            ])}
            {node.type === 'Toggle' && (
                <Field label="초기 상태" type="checkbox" value={node.props.isOn} onChange={value => update({isOn: value})} />
            )}
            {node.type === 'Slider' && (
                <>
                    {field('최솟값', 'minimum', null, 'number')}
                    {field('최댓값', 'maximum', null, 'number')}
                    {field('초기값', 'value', null, 'number')}
                </>
            )}
            {node.type === 'Spacer' && field('최소 길이', 'minLength', null, 'number')}
        </div>
    );
};

const UIDesignerTab = () => {
    const {
        ast,
        setAst,
        selectedId,
        setSelectedId,
        setLastPlacementNotice,
        uiBlocksPresent
    } = useUIProject();
    const [copied, setCopied] = React.useState(false);
    const [rootDropActive, setRootDropActive] = React.useState(false);

    React.useEffect(() => {
        if (!findNodeById(ast, selectedId)) setSelectedId(ast.id);
    }, [ast, selectedId, setSelectedId]);

    const current = findNodeById(ast, selectedId);
    const swiftResult = React.useMemo(() => generateSwiftFromUIAst(ast), [ast]);
    const update = patch => setAst(previous => updateNodeProps(previous, selectedId, patch));
    const handleInlineUpdate = (id, patch) => setAst(previous => updateNodeProps(previous, id, patch));

    const flash = (type, message) => {
        setLastPlacementNotice({type, message, at: Date.now()});
    };

    const add = type => {
        const item = createUINode(type);
        if (!item) return;
        const target = findNodeById(ast, selectedId);
        const targetId = target && containerTypes.has(target.type) ? target.id : ast.id;
        const ruleTarget = findNodeById(ast, targetId);
        const check = canAcceptChild(ruleTarget.type, type);
        if (!check.allowed) {
            flash('error', check.reason);
            return;
        }
        const res = insertNodeRelative(ast, targetId, 'inside', item);
        if (res.inserted) {
            setAst(res.ast);
            setSelectedId(item.id);
            flash(res.warning ? 'warning' : 'success', res.warning || `${type} 추가 · Swift 코드 및 블록 반영됨`);
        }
    };

    const handleDropAction = (source, targetId, position) => {
        if (source.kind === 'component') {
            const item = createUINode(source.type);
            if (!item) return;
            const res = insertNodeRelative(ast, targetId, position, item);
            if (!res.inserted) {
                flash('error', res.error);
                return;
            }
            setAst(res.ast);
            setSelectedId(item.id);
            flash(res.warning ? 'warning' : 'success', res.warning || `${source.type} 배치 · Swift 코드 및 블록 반영됨`);
        } else if (source.kind === 'node') {
            if (isDescendant(ast, source.id, targetId)) {
                flash('error', '상위 컨테이너를 자기 하위 요소 안으로 이동할 수 없습니다.');
                return;
            }
            const res = moveNodeRelative(ast, source.id, targetId, position);
            if (!res.moved) {
                flash('error', res.error);
                return;
            }
            setAst(res.ast);
            setSelectedId(source.id);
            flash(res.warning ? 'warning' : 'success', res.warning || `${source.type} 이동 · Swift 코드 및 블록 반영됨`);
        }
    };

    const removeNode = id => {
        if (id === ast.id) return;
        setAst(previous => removeNodeById(previous, id));
        if (selectedId === id) setSelectedId(ast.id);
        flash('success', '요소 삭제 · Swift 코드 및 블록 반영됨');
    };

    const handleCopySwift = async () => {
        try {
            await navigator.clipboard.writeText(swiftResult.code);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1400);
        } catch (error) { /* clipboard unavailable */ }
    };

    const handleRootDrop = event => {
        event.preventDefault();
        event.stopPropagation();
        setRootDropActive(false);
        const nodePayload = event.dataTransfer.getData(DRAG_MIME_NODE);
        const componentPayload = event.dataTransfer.getData(DRAG_MIME_COMPONENT);
        if (nodePayload) {
            try {
                const parsed = JSON.parse(nodePayload);
                handleDropAction({kind: 'node', id: parsed.id, type: parsed.type}, ast.id, 'inside');
            } catch (error) { /* ignore malformed payload */ }
        } else if (componentPayload && componentTypes.includes(componentPayload)) {
            handleDropAction({kind: 'component', type: componentPayload}, ast.id, 'inside');
        }
    };

    return (
        <section className={styles.uiDesigner}>
            <header className={styles.uiPanelHeader}>
                <div>
                    <strong>{'UI Designer'}</strong>
                    <span>{'오른쪽 시뮬레이터 무대와 실시간 연동되며, 드래그 스냅 배치 시 SwiftUI 코드와 블록에 즉시 반영됩니다.'}</span>
                </div>
                <button
                    type="button"
                    onClick={() => setAst(previous => ({...previous, props: {...previous.props, title: 'Screen'}}))}
                >
                    {'제목 초기화'}
                </button>
            </header>
            {uiBlocksPresent ? (
                <p className={styles.uiNotice}>
                    {'UI 블록 워크스페이스와 양방향 동기화 중입니다. 계층·속성·드래그 편집 내용이 Blockly와 Swift 코드에 즉시 반영됩니다.'}
                </p>
            ) : null}

            <div className={styles.cinderPaletteGrid} aria-label="Component palette">
                {componentTypes.map(type => {
                    const isContainer = containerTypes.has(type);
                    return (
                        <button
                            key={type}
                            type="button"
                            draggable
                            className={styles.cinderPaletteCard}
                            onClick={() => add(type)}
                            onDragStart={event => {
                                event.dataTransfer.effectAllowed = 'copy';
                                event.dataTransfer.setData(DRAG_MIME_COMPONENT, type);
                                event.dataTransfer.setData('text/plain', type);
                            }}
                        >
                            <span className={styles.cinderPaletteHandle} aria-hidden="true">{'⋮⋮'}</span>
                            <span className={styles.cinderPaletteName}>{type}</span>
                            {isContainer ? <small className={styles.cinderContainerTag}>{'container'}</small> : null}
                        </button>
                    );
                })}
            </div>

            <div className={styles.uiDesignerLayout}>
                <aside className={styles.uiHierarchy}>
                    <strong>{'레이아웃 블록 (인라인 편집 · 드래그 이동)'}</strong>
                    <div className={styles.cinderTreeRoot}>
                        <Tree
                            node={ast}
                            ast={ast}
                            selectedId={selectedId}
                            onSelect={setSelectedId}
                            onInlineUpdate={handleInlineUpdate}
                            onRemove={removeNode}
                            onDropAction={handleDropAction}
                        />
                    </div>
                    <div
                        className={[styles.cinderRootDropZone, rootDropActive ? styles.cinderRootDropActive : ''].filter(Boolean).join(' ')}
                        aria-label="Drop component to root stack"
                        onDragOver={event => {
                            event.preventDefault();
                            setRootDropActive(true);
                        }}
                        onDragLeave={() => setRootDropActive(false)}
                        onDrop={handleRootDrop}
                    >
                        {`여기에 놓아 최상위 ${ast.type}에 추가`}
                    </div>
                    <div className={styles.uiToolbar}>
                        <button type="button" onClick={() => setAst(previous => moveSibling(previous, selectedId, -1))}>{'위로'}</button>
                        <button type="button" onClick={() => setAst(previous => moveSibling(previous, selectedId, 1))}>{'아래로'}</button>
                        <button type="button" onClick={() => removeNode(selectedId)} disabled={selectedId === ast.id}>{'삭제'}</button>
                    </div>
                    <small className={styles.uiHint}>
                        {'SwiftUI 문법 규칙에 따라 NavigationStack 중첩, TabView 내 Spacer 단독 배치, 리프 요소 내부 삽입은 자동 차단됩니다.'}
                    </small>
                </aside>
                <div className={styles.uiPropertyPanel}>
                    <Inspector node={current} update={update} />
                    <div className={styles.cinderInlineCodeWrap}>
                        <div className={styles.cinderInlineCodeHeader}>
                            <strong>{'실시간 SwiftUI 코드'}</strong>
                            <button type="button" onClick={handleCopySwift} disabled={!swiftResult.code}>
                                {copied ? '복사됨' : '복사'}
                            </button>
                        </div>
                        <pre className={styles.cinderInlineCode}>
                            <code>{swiftResult.code || '// SwiftUI 코드 생성 대기 중'}</code>
                        </pre>
                    </div>
                    <p className={styles.uiApproxNote}>
                        {'오른쪽 무대의 시뮬레이터는 선택한 기기 비율에 맞춘 HTML/CSS 근사 프리뷰입니다. 실제 SwiftUI 폰트 메트릭 및 네이티브 컨트롤과 차이가 있을 수 있습니다.'}
                    </p>
                </div>
            </div>
        </section>
    );
};

export default UIDesignerTab;
