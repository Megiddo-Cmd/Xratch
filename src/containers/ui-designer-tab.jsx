/* eslint-disable react/jsx-no-literals -- Static labels for the editor controls. */
import React from 'react';
import {componentTypes, containerTypes} from '../../swift-codegen/src/ui-ast.js';
import {useUIProject} from '../lib/ui-project-context.jsx';
import styles from '../components/gui/gui.css';

const uid = () => `ui-${Math.random().toString(36).slice(2, 10)}`;
const defaults = type => {
    const props = {
        VStack: {spacing: 12, alignment: 'center'}, HStack: {spacing: 12}, ZStack: {}, Text: {text: 'Text', fontSize: 17, weight: 'regular'},
        Button: {title: 'Button', style: 'prominent'}, Image: {systemName: 'star'}, TextField: {placeholder: 'Enter text', label: ''},
        Toggle: {title: 'Toggle', isOn: true}, Slider: {minimum: 0, maximum: 100, value: 50}, List: {}, ScrollView: {},
        NavigationStack: {title: 'Screen'}, TabView: {title: 'Tab'}, Spacer: {minLength: 8}, Divider: {}
    }[type] || {};
    return {id: uid(), type, props, children: []};
};
const updateNode = (node, id, update) => node.id === id ? update(node) : {...node, children: (node.children || []).map(child => updateNode(child, id, update))};
const removeNode = (node, id) => ({...node, children: (node.children || []).filter(child => child.id !== id).map(child => removeNode(child, id))});
const addToNode = (node, id, child) => node.id === id ? {...node, children: [...(node.children || []), child]} : {...node, children: (node.children || []).map(item => addToNode(item, id, child))};
const moveSibling = (node, id, direction) => {
    const children = [...(node.children || [])];
    const index = children.findIndex(child => child.id === id);
    if (index >= 0) {
        const nextIndex = index + direction;
        if (nextIndex < 0 || nextIndex >= children.length) return node;
        [children[index], children[nextIndex]] = [children[nextIndex], children[index]];
        return {...node, children};
    }
    return {...node, children: children.map(child => moveSibling(child, id, direction))};
};
const findNode = (node, id) => node.id === id ? node : (node.children || []).map(child => findNode(child, id)).find(Boolean);

const Tree = ({node, selected, onSelect, depth = 0}) => (
    <div className={styles.uiTreeItem}>
        <button type="button" className={selected === node.id ? styles.uiTreeSelected : ''} style={{marginLeft: `${depth * 14}px`}} onClick={() => onSelect(node.id)}>
            <span>{node.type}</span><small>{node.props?.title || node.props?.text || node.props?.placeholder || ''}</small>
        </button>
        {(node.children || []).map(child => <Tree key={child.id} node={child} selected={selected} onSelect={onSelect} depth={depth + 1} />)}
    </div>
);

const Field = ({label, value, onChange, type = 'text', options}) => (
    <label className={styles.uiField}>{label}
        {options ? <select value={value ?? options[0].value} onChange={event => onChange(event.target.value)}>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select> :
            type === 'checkbox' ? <input type="checkbox" checked={Boolean(value)} onChange={event => onChange(event.target.checked)} /> :
                <input type={type} value={value ?? ''} onChange={event => onChange(type === 'number' ? Number(event.target.value) : event.target.value)} />}
    </label>
);

const Inspector = ({node, update}) => {
    if (!node) return <p className={styles.uiHint}>Select a component in the hierarchy.</p>;
    const field = (label, key, options) => <Field key={key} label={label} value={node.props[key]} options={options} onChange={value => update({[key]: value})} />;
    return <div className={styles.uiInspector}>
        <strong>{node.type} properties</strong>
        {['Text', 'Button', 'Toggle', 'NavigationStack', 'TabView'].includes(node.type) && field(node.type === 'Text' ? 'Text' : 'Title', node.type === 'Text' ? 'text' : (node.type === 'NavigationStack' ? 'title' : (node.type === 'TabView' ? 'tabTitle' : 'title')))}
        {node.type === 'Image' && field('SF Symbol', 'systemName')}
        {node.type === 'TextField' && field('Placeholder', 'placeholder')}
        {['VStack', 'HStack'].includes(node.type) && field('Spacing', 'spacing', null)}
        {node.type === 'Text' && <>
            {field('Font size', 'fontSize', null)}
            {field('Weight', 'weight', [{value: 'regular', label: 'Regular'}, {value: 'medium', label: 'Medium'}, {value: 'semibold', label: 'Semibold'}, {value: 'bold', label: 'Bold'}])}
            {field('Alignment', 'alignment', [{value: 'leading', label: 'Leading'}, {value: 'center', label: 'Center'}, {value: 'trailing', label: 'Trailing'}])}
        </>}
        {node.type === 'Button' && field('Style', 'style', [{value: 'prominent', label: 'Prominent'}, {value: 'bordered', label: 'Bordered'}, {value: 'plain', label: 'Plain'}])}
        {node.type === 'Toggle' && <Field label="Initial state" type="checkbox" value={node.props.isOn} onChange={value => update({isOn: value})} />}
        {node.type === 'Slider' && <>{field('Minimum', 'minimum', null)}{field('Maximum', 'maximum', null)}{field('Value', 'value', null)}</>}
        {node.type === 'Spacer' && field('Minimum length', 'minLength', null)}
    </div>;
};

const UIDesignerTab = () => {
    const {ast, setAst, uiBlocksPresent} = useUIProject();
    const [selected, setSelected] = React.useState(ast.id);
    React.useEffect(() => { if (!findNode(ast, selected)) setSelected(ast.id); }, [ast, selected]);
    const current = findNode(ast, selected);
    const update = patch => setAst(previous => updateNode(previous, selected, node => ({...node, props: {...node.props, ...patch}})));
    const add = type => {
        const item = defaults(type);
        setAst(previous => {
            const target = findNode(previous, selected);
            const parentId = target && containerTypes.has(target.type) ? selected : previous.id;
            return addToNode(previous, parentId, item);
        });
        setSelected(item.id);
    };
    const removeSelected = () => {
        if (selected === ast.id) return;
        setAst(previous => removeNode(previous, selected));
        setSelected(ast.id);
    };
    return <section className={styles.uiDesigner}>
        <header className={styles.uiPanelHeader}>
            <div><strong>UI Designer</strong><span>One shared component tree drives preview and SwiftUI generation.</span></div>
            <button type="button" onClick={() => setAst(previous => ({...previous, props: {...previous.props, title: 'Screen'}}))}>Reset title</button>
        </header>
        {uiBlocksPresent && <p className={styles.uiNotice}>UI blocks are synchronized with this component tree. Designer edits are mirrored back to the Blockly workspace.</p>}
        <div className={styles.uiDesignerLayout}>
            <aside className={styles.uiHierarchy}>
                <strong>Hierarchy</strong>
                <Tree node={ast} selected={selected} onSelect={setSelected} />
                <div className={styles.uiToolbar}>
                    <select id="ui-component-type" defaultValue="Text">{componentTypes.map(type => <option key={type}>{type}</option>)}</select>
                    <button type="button" onClick={() => add(document.getElementById('ui-component-type')?.value || 'Text')}>Add</button>
                </div>
                <div className={styles.uiToolbar}>
                    <button type="button" onClick={() => setAst(previous => moveSibling(previous, selected, -1))}>Move up</button>
                    <button type="button" onClick={() => setAst(previous => moveSibling(previous, selected, 1))}>Move down</button>
                    <button type="button" onClick={removeSelected} disabled={selected === ast.id}>Delete</button>
                </div>
                <small className={styles.uiHint}>Containers accept child components; other components are added to the screen root.</small>
            </aside>
            <div className={styles.uiPropertyPanel}>
                <Inspector node={current} update={update} />
                <p className={styles.uiApproxNote}>CSS preview approximates SwiftUI layout. Font metrics, native controls, and platform rendering can differ.</p>
            </div>
        </div>
    </section>;
};

export default UIDesignerTab;
