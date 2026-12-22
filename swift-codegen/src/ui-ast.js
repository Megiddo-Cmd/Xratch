const COMPONENTS = new Set([
    'VStack', 'HStack', 'ZStack', 'Text', 'Button', 'Image', 'TextField', 'Toggle', 'Slider',
    'List', 'ScrollView', 'NavigationStack', 'TabView', 'Spacer', 'Divider'
]);

const makeNode = (type, props = {}, children = [], id = `ui-${Math.random().toString(36).slice(2, 10)}`) => ({
    id,
    type,
    props,
    children
});

export const createDefaultUIAst = () => makeNode('NavigationStack', {title: 'Home'}, [
    makeNode('VStack', {spacing: 16, alignment: 'center'}, [
        makeNode('Text', {text: 'Hello, Xratch!', fontSize: 28, weight: 'bold', alignment: 'center'}),
        makeNode('TextField', {placeholder: 'Enter your name', label: 'Name'}),
        makeNode('Button', {title: 'Tap me', style: 'prominent'}),
        makeNode('Toggle', {title: 'Enable notifications', isOn: true}),
        makeNode('Spacer', {minLength: 12})
    ])
]);

export const componentTypes = [...COMPONENTS];
export const containerTypes = new Set(['VStack', 'HStack', 'ZStack', 'List', 'ScrollView', 'NavigationStack', 'TabView']);

const isPlainObject = value => value && typeof value === 'object' && !Array.isArray(value);

export const normalizeUIAst = input => {
    const node = isPlainObject(input) ? input : createDefaultUIAst();
    const visit = (current, seen = new Set()) => {
        if (!isPlainObject(current) || seen.has(current) || !COMPONENTS.has(current.type)) return null;
        const nextSeen = new Set(seen);
        nextSeen.add(current);
        const props = isPlainObject(current.props) ? {...current.props} : {};
        const children = Array.isArray(current.children) ? current.children
            .map(child => visit(child, nextSeen)).filter(Boolean) : [];
        return {
            id: typeof current.id === 'string' && current.id ? current.id : makeNode(current.type).id,
            type: current.type,
            props,
            children: containerTypes.has(current.type) ? children : []
        };
    };
    return visit(node) || createDefaultUIAst();
};

export const validateUIAst = ast => {
    const diagnostics = [];
    const seen = new Set();
    const active = new Set();
    const walk = (node, path = 'root') => {
        if (!isPlainObject(node)) {
            diagnostics.push({severity: 'error', path, message: 'Component must be an object.'});
            return;
        }
        if (active.has(node)) {
            diagnostics.push({severity: 'error', path, message: 'Cyclic component tree is not supported.'});
            return;
        }
        if (!COMPONENTS.has(node.type)) {
            diagnostics.push({severity: 'error', path, message: `Unsupported UI component: ${String(node.type)}.`});
            return;
        }
        if (typeof node.id !== 'string' || !node.id) {
            diagnostics.push({severity: 'error', path, message: 'Component id is required.'});
        } else if (seen.has(node.id)) {
            diagnostics.push({severity: 'error', path, message: `Duplicate component id: ${node.id}.`});
        } else {
            seen.add(node.id);
        }
        if (!isPlainObject(node.props)) {
            diagnostics.push({severity: 'error', path, message: 'Component props must be an object.'});
        }
        if (node.children !== undefined && !Array.isArray(node.children)) {
            diagnostics.push({severity: 'error', path, message: 'Component children must be an array.'});
        }
        active.add(node);
        (Array.isArray(node.children) ? node.children : []).forEach((child, index) => walk(child, `${path}.children[${index}]`));
        active.delete(node);
    };
    walk(ast);
    return diagnostics;
};

const blockField = (block, key, fallback = '') => {
    const value = block?.fields?.[key];
    if (Array.isArray(value)) return value[0] ?? fallback;
    if (isPlainObject(value) && Object.prototype.hasOwnProperty.call(value, 'value')) return value.value ?? fallback;
    return value ?? fallback;
};

/** Convert Xratch declarative component blocks into the shared UI AST. */
export const uiAstFromScratchProject = project => {
    const roots = [];
    const diagnostics = [];
    const propsFor = (type, block, isContainer) => {
        const content = blockField(block, 'CONTENT', '');
        if (isContainer) {
            if (type === 'NavigationStack') return {title: content || 'Home'};
            if (type === 'TabView') return {tabTitle: content || 'Tab'};
            return ['VStack', 'HStack'].includes(type) ? {spacing: Number(blockField(block, 'SPACING', '12'))} : {};
        }
        switch (type) {
        case 'Text': return {text: content || 'Text'};
        case 'Button': return {title: content || 'Button'};
        case 'Image': return {systemName: content || 'star'};
        case 'TextField': return {placeholder: content || 'Enter text'};
        case 'Toggle': return {title: content || 'Toggle'};
        default: return {};
        }
    };
    for (const target of project?.targets ?? []) {
        const blocks = target.blocks ?? {};
        const starts = Object.values(blocks).filter(block => block.topLevel && String(block.opcode || '').startsWith('xratchui_'));
        for (const first of starts) {
            const stack = [];
            const visited = new Set();
            let block = first;
            while (block && !visited.has(block)) {
                visited.add(block);
                const opcode = String(block.opcode || '');
                const generic = opcode === 'xratchui_component' || opcode === 'xratchui_container';
                const blockType = generic ? blockField(block, 'TYPE', '') : opcode.slice('xratchui_'.length);
                if (!COMPONENTS.has(blockType)) {
                    diagnostics.push({severity: 'warning', opcode, message: 'This UI block has no AST mapping and was omitted.'});
                } else {
                    const isContainer = containerTypes.has(blockType);
                    const depth = generic ? Math.max(0, Math.min(20, Number(blockField(block, 'DEPTH', isContainer ? '0' : '1')) || 0)) : 0;
                    let savedProps = {};
                    let savedId;
                    const serializedProps = blockField(block, 'PROPS', '');
                    if (serializedProps) {
                        try {
                            const parsed = JSON.parse(serializedProps);
                            if (isPlainObject(parsed)) {
                                savedProps = parsed;
                                savedId = typeof savedProps.__xratchId === 'string' ? savedProps.__xratchId : undefined;
                                delete savedProps.__xratchId;
                            } else {
                                diagnostics.push({severity: 'warning', opcode, message: 'UI component properties must be a JSON object; defaults were used.'});
                            }
                        } catch (error) {
                            diagnostics.push({severity: 'warning', opcode, message: 'UI component properties contain invalid JSON; defaults were used.'});
                        }
                    }
                    const node = makeNode(blockType, {...savedProps, ...propsFor(blockType, block, isContainer)}, [], savedId);
                    if (depth === 0 || stack[depth - 1]) {
                        if (depth === 0) roots.push(node);
                        else stack[depth - 1].children.push(node);
                    } else {
                        diagnostics.push({severity: 'warning', opcode, message: `Depth ${depth} has no parent container; component was placed at the root.`});
                        roots.push(node);
                    }
                    stack.length = depth;
                    if (isContainer && depth < 21) stack[depth] = node;
                }
                block = block.next ? blocks[block.next] : null;
            }
            if (block && visited.has(block)) diagnostics.push({severity: 'error', opcode: first.opcode, message: 'Cycle detected in UI component block chain.'});
        }
    }
    if (!roots.length) return {ast: null, diagnostics};
    const ast = roots.length === 1 ? roots[0] : makeNode('VStack', {spacing: 12}, roots);
    return {ast, diagnostics};
};
