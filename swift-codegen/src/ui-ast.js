const COMPONENTS = new Set([
    'VStack', 'HStack', 'ZStack', 'Text', 'Button', 'Image', 'TextField', 'Toggle', 'Slider',
    'List', 'ScrollView', 'NavigationStack', 'TabView', 'Spacer', 'Divider'
]);

export const componentTypes = [...COMPONENTS];
export const containerTypes = new Set(['VStack', 'HStack', 'ZStack', 'List', 'ScrollView', 'NavigationStack', 'TabView']);

const makeNode = (type, props = {}, children = [], id = `ui-${Math.random().toString(36).slice(2, 10)}`) => ({
    id,
    type,
    props,
    children
});

export const defaultPropsFor = type => {
    const map = {
        VStack: {spacing: 12, alignment: 'center'},
        HStack: {spacing: 12},
        ZStack: {},
        Text: {text: 'Text', fontSize: 17, weight: 'regular', alignment: 'leading'},
        Button: {title: 'Button', style: 'prominent'},
        Image: {systemName: 'star'},
        TextField: {placeholder: 'Enter text', label: ''},
        Toggle: {title: 'Toggle', isOn: true},
        Slider: {minimum: 0, maximum: 100, value: 50},
        List: {},
        ScrollView: {},
        NavigationStack: {title: 'Screen'},
        TabView: {tabTitle: 'Tab'},
        Spacer: {minLength: 8},
        Divider: {}
    };
    return map[type] ? {...map[type]} : {};
};

export const createUINode = (type, propOverrides = {}, children = []) => {
    if (!COMPONENTS.has(type)) return null;
    return makeNode(type, {...defaultPropsFor(type), ...propOverrides}, containerTypes.has(type) ? children : []);
};

export const createDefaultUIAst = () => makeNode('NavigationStack', {title: 'Home'}, [
    makeNode('VStack', {spacing: 16, alignment: 'center'}, [
        makeNode('Text', {text: 'Hello, Xratch!', fontSize: 28, weight: 'bold', alignment: 'center'}),
        makeNode('TextField', {placeholder: 'Enter your name', label: 'Name'}),
        makeNode('Button', {title: 'Tap me', style: 'prominent'}),
        makeNode('Toggle', {title: 'Enable notifications', isOn: true}),
        makeNode('Spacer', {minLength: 12})
    ])
]);

const isPlainObject = value => value && typeof value === 'object' && !Array.isArray(value);

/**
 * SwiftUI syntax-aware containment rule checker.
 * Returns {allowed: boolean, warning?: string, reason?: string}.
 */
export const canAcceptChild = (parentType, childType) => {
    if (!COMPONENTS.has(parentType)) {
        return {allowed: false, reason: `지원하지 않는 부모 요소입니다: ${String(parentType)}`};
    }
    if (!COMPONENTS.has(childType)) {
        return {allowed: false, reason: `지원하지 않는 컴포넌트입니다: ${String(childType)}`};
    }
    if (!containerTypes.has(parentType)) {
        return {allowed: false, reason: `${parentType} 요소는 내부에 하위 요소를 담을 수 없습니다.`};
    }
    if (parentType === 'NavigationStack' && childType === 'NavigationStack') {
        return {allowed: false, reason: 'SwiftUI 문법상 NavigationStack 안에 NavigationStack을 중첩할 수 없습니다.'};
    }
    if (parentType === 'TabView' && childType === 'TabView') {
        return {allowed: false, reason: 'TabView 안에 TabView를 직접 중첩할 수 없습니다.'};
    }
    if (parentType === 'TabView' && (childType === 'Spacer' || childType === 'Divider')) {
        return {
            allowed: false,
            reason: `TabView 최상위 탭으로 ${childType}를 배치할 수 없습니다. VStack 같은 컨테이너를 먼저 넣으세요.`
        };
    }
    if (parentType === 'ZStack' && childType === 'Spacer') {
        return {
            allowed: true,
            warning: 'ZStack 내부의 Spacer는 겹침 레이아웃에서 의도대로 동작하지 않을 수 있습니다.'
        };
    }
    return {allowed: true};
};

export const findNodeById = (node, id) => {
    if (!node || !id) return null;
    if (node.id === id) return node;
    for (const child of node.children || []) {
        const found = findNodeById(child, id);
        if (found) return found;
    }
    return null;
};

export const findParentAndIndex = (root, targetId, parent = null) => {
    if (!root || !targetId) return null;
    const children = root.children || [];
    const index = children.findIndex(child => child.id === targetId);
    if (index >= 0) return {parent: root, index, node: children[index]};
    for (const child of children) {
        const found = findParentAndIndex(child, targetId, root);
        if (found) return found;
    }
    return parent === null && root.id === targetId ? {parent: null, index: -1, node: root} : null;
};

export const isDescendant = (root, ancestorId, candidateId) => {
    if (!ancestorId || !candidateId) return false;
    const ancestor = findNodeById(root, ancestorId);
    if (!ancestor) return false;
    return Boolean(findNodeById(ancestor, candidateId));
};

export const updateNodeProps = (node, id, patch) => {
    if (!node) return node;
    if (node.id === id) return {...node, props: {...node.props, ...patch}};
    return {...node, children: (node.children || []).map(child => updateNodeProps(child, id, patch))};
};

export const removeNodeById = (node, id) => {
    if (!node || node.id === id) return node;
    return {
        ...node,
        children: (node.children || [])
            .filter(child => child.id !== id)
            .map(child => removeNodeById(child, id))
    };
};

const addChildAt = (node, parentId, child, index) => {
    if (node.id === parentId) {
        const nextChildren = [...(node.children || [])];
        const insertIndex = index === undefined ? nextChildren.length : Math.max(0, Math.min(nextChildren.length, index));
        nextChildren.splice(insertIndex, 0, child);
        return {...node, children: nextChildren};
    }
    return {...node, children: (node.children || []).map(item => addChildAt(item, parentId, child, index))};
};

export const moveSibling = (node, id, direction) => {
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

/**
 * Insert a new node relative to targetId ('before' | 'after' | 'inside').
 */
export const insertNodeRelative = (ast, targetId, position, newNode) => {
    if (!ast || !newNode || !COMPONENTS.has(newNode.type)) {
        return {ast, inserted: false, error: '유효하지 않은 컴포넌트입니다.'};
    }
    const targetInfo = findParentAndIndex(ast, targetId);
    if (!targetInfo) {
        return {ast, inserted: false, error: '배치할 대상 요소를 찾을 수 없습니다.'};
    }
    let parent;
    let index;
    if (position === 'inside' || !targetInfo.parent) {
        parent = targetInfo.node;
        index = (parent.children || []).length;
    } else {
        parent = targetInfo.parent;
        index = position === 'before' ? targetInfo.index : targetInfo.index + 1;
    }
    const check = canAcceptChild(parent.type, newNode.type);
    if (!check.allowed) {
        return {ast, inserted: false, error: check.reason};
    }
    return {
        ast: addChildAt(ast, parent.id, newNode, index),
        inserted: true,
        parentId: parent.id,
        warning: check.warning
    };
};

/**
 * Move an existing node relative to targetId ('before' | 'after' | 'inside').
 */
export const moveNodeRelative = (ast, sourceId, targetId, position) => {
    if (!ast || !sourceId || !targetId) {
        return {ast, moved: false, error: '이동할 요소 또는 대상이 지정되지 않았습니다.'};
    }
    if (sourceId === ast.id) {
        return {ast, moved: false, error: '루트 컨테이너는 이동할 수 없습니다.'};
    }
    if (sourceId === targetId) {
        return {ast, moved: false, error: '자기 자신 위치로는 이동할 수 없습니다.'};
    }
    if (isDescendant(ast, sourceId, targetId)) {
        return {ast, moved: false, error: '상위 컨테이너를 자기 하위 요소 안으로 이동할 수 없습니다.'};
    }
    const sourceInfo = findParentAndIndex(ast, sourceId);
    const targetInfo = findParentAndIndex(ast, targetId);
    if (!sourceInfo || !targetInfo) {
        return {ast, moved: false, error: '이동할 요소 또는 대상 요소를 찾을 수 없습니다.'};
    }

    let parent;
    let rawIndex;
    if (position === 'inside' || !targetInfo.parent) {
        parent = targetInfo.node;
        rawIndex = (parent.children || []).length;
    } else {
        parent = targetInfo.parent;
        rawIndex = position === 'before' ? targetInfo.index : targetInfo.index + 1;
    }

    const check = canAcceptChild(parent.type, sourceInfo.node.type);
    if (!check.allowed) {
        return {ast, moved: false, error: check.reason};
    }

    const adjustedIndex = sourceInfo.parent?.id === parent.id && sourceInfo.index < rawIndex
        ? rawIndex - 1
        : rawIndex;

    const withoutSource = removeNodeById(ast, sourceId);
    return {
        ast: addChildAt(withoutSource, parent.id, sourceInfo.node, adjustedIndex),
        moved: true,
        parentId: parent.id,
        warning: check.warning
    };
};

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
    const walk = (node, path = 'root', parentType = null) => {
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
        if (parentType) {
            const rule = canAcceptChild(parentType, node.type);
            if (!rule.allowed) {
                diagnostics.push({severity: 'error', path, message: rule.reason});
            } else if (rule.warning) {
                diagnostics.push({severity: 'warning', path, message: rule.warning});
            }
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
        (Array.isArray(node.children) ? node.children : []).forEach((child, index) => walk(child, `${path}.children[${index}]`, node.type));
        active.delete(node);
    };
    walk(ast);
    return diagnostics;
};

const blockField = (block, blocks, key, fallback = '') => {
    const fieldVal = block?.fields?.[key];
    if (fieldVal !== undefined && fieldVal !== null) {
        if (Array.isArray(fieldVal)) return fieldVal[0] ?? fallback;
        if (isPlainObject(fieldVal) && Object.prototype.hasOwnProperty.call(fieldVal, 'value')) return fieldVal.value ?? fallback;
        return fieldVal;
    }
    const input = block?.inputs?.[key];
    const inputBlockId = Array.isArray(input) ? input[1] : (input?.block || input?.shadow);
    const inputBlock = inputBlockId ? blocks?.[inputBlockId] : null;
    if (inputBlock) {
        const textField = inputBlock.fields?.TEXT ?? inputBlock.fields?.NUM ?? inputBlock.fields?.VALUE;
        if (Array.isArray(textField)) return textField[0] ?? fallback;
        if (isPlainObject(textField) && Object.prototype.hasOwnProperty.call(textField, 'value')) return textField.value ?? fallback;
        if (textField !== undefined && textField !== null) return textField;
    }
    return fallback;
};

/** Convert Xratch declarative component blocks (SUBSTACK C-blocks and legacy DEPTH chains) into the shared UI AST. */
export const uiAstFromScratchProject = project => {
    const roots = [];
    const diagnostics = [];
    const propsFor = (type, block, blocks, isContainer) => {
        const content = blockField(block, blocks, 'CONTENT', '');
        if (isContainer) {
            if (type === 'NavigationStack') return {title: content || 'Home'};
            if (type === 'TabView') return {tabTitle: content || 'Tab'};
            return ['VStack', 'HStack'].includes(type) ? {spacing: Number(blockField(block, blocks, 'SPACING', '12'))} : {};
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
    const buildNode = (block, blocks) => {
        const opcode = String(block.opcode || '');
        const generic = opcode === 'xratchui_component' || opcode === 'xratchui_container';
        const blockType = generic ? blockField(block, blocks, 'TYPE', '') : opcode.slice('xratchui_'.length);
        if (!COMPONENTS.has(blockType)) {
            if (opcode.startsWith('xratchui_')) {
                diagnostics.push({severity: 'warning', opcode, message: 'This UI block has no AST mapping and was omitted.'});
            }
            return null;
        }
        const isContainer = containerTypes.has(blockType);
        let savedProps = {};
        let savedId;
        const serializedProps = blockField(block, blocks, 'PROPS', '');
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
        return makeNode(blockType, {...savedProps, ...propsFor(blockType, block, blocks, isContainer)}, [], savedId);
    };
    const getSubstackStart = (block, blocks) => {
        const sub = block?.inputs?.SUBSTACK;
        if (!sub) return null;
        const subId = Array.isArray(sub) ? sub[1] : sub.block;
        return subId ? blocks[subId] || null : null;
    };
    const walkSubstack = (startBlock, blocks, visited) => {
        const list = [];
        let current = startBlock;
        while (current && !visited.has(current)) {
            visited.add(current);
            const node = buildNode(current, blocks);
            if (node) {
                const nestedStart = getSubstackStart(current, blocks);
                if (nestedStart && containerTypes.has(node.type)) {
                    node.children = walkSubstack(nestedStart, blocks, visited);
                }
                list.push(node);
            }
            current = current.next ? blocks[current.next] : null;
        }
        return list;
    };
    for (const target of project?.targets ?? []) {
        const blocks = target.blocks ?? {};
        const starts = Object.values(blocks).filter(block => block.topLevel && String(block.opcode || '').startsWith('xratchui_'));
        for (const first of starts) {
            const visited = new Set();
            let usesSubstack = false;
            let probe = first;
            while (probe && !visited.has(probe)) {
                visited.add(probe);
                if (getSubstackStart(probe, blocks)) {
                    usesSubstack = true;
                    break;
                }
                probe = probe.next ? blocks[probe.next] : null;
            }
            visited.clear();
            if (usesSubstack) {
                roots.push(...walkSubstack(first, blocks, visited));
            } else {
                const stack = [];
                let block = first;
                while (block && !visited.has(block)) {
                    visited.add(block);
                    const node = buildNode(block, blocks);
                    if (node) {
                        const isContainer = containerTypes.has(node.type);
                        const opcode = String(block.opcode || '');
                        const generic = opcode === 'xratchui_component' || opcode === 'xratchui_container';
                        const depth = generic ? Math.max(0, Math.min(20, Number(blockField(block, blocks, 'DEPTH', isContainer ? '0' : '1')) || 0)) : 0;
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
    }
    if (!roots.length) return {ast: null, diagnostics};
    const ast = roots.length === 1 ? roots[0] : makeNode('VStack', {spacing: 12}, roots);
    return {ast, diagnostics};
};
