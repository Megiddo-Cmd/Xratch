import React from 'react';
import {containerTypes, createDefaultUIAst, uiAstFromScratchProject} from '../../swift-codegen/src/ui-ast.js';

const UIProjectContext = React.createContext(null);
const storageKey = id => `xratch.uiAst.v1.${String(id || 'local')}`;
const isUIBlock = block => String(block?.opcode || '').startsWith('xratchui_');
const getField = (node, type) => {
    const props = node.props || {};
    if (type === 'NavigationStack') return props.title || 'Home';
    if (type === 'TabView') return props.tabTitle || props.title || 'Tab';
    if (type === 'Text') return props.text || 'Text';
    if (type === 'Button' || type === 'Toggle') return props.title || type;
    if (type === 'Image') return props.systemName || 'star';
    if (type === 'TextField') return props.placeholder || 'Enter text';
    return '';
};

const flattenAst = ast => {
    const result = [];
    const visit = (node, depth) => {
        if (!node || !node.type) return;
        result.push({node, depth});
        (node.children || []).forEach(child => visit(child, depth + 1));
    };
    visit(ast, 0);
    return result;
};

const syncAstToBlocks = (vm, ast) => {
    if (!vm?.runtime || !ast || !vm.runtime.targets?.length) return;
    const targets = vm.runtime.targets.filter(target => target.isOriginal !== false && target.blocks);
    const uiIdsByTarget = new Map(targets.map(target => [target, new Set(
        Object.values(target.blocks._blocks || {}).filter(isUIBlock).map(block => block.id)
    )]));

    for (const target of targets) {
        const blocks = target.blocks;
        const uiIds = uiIdsByTarget.get(target);
        if (!uiIds.size) continue;
        const externalSuccessors = new Set();
        for (const block of Object.values(blocks._blocks)) {
            if (uiIds.has(block.id)) {
                if (block.next && !uiIds.has(block.next)) externalSuccessors.add(block.next);
                block.next = null;
                block.parent = null;
                block.topLevel = false;
            } else if (uiIds.has(block.next)) {
                block.next = null;
            }
        }
        for (const id of externalSuccessors) {
            const block = blocks._blocks[id];
            if (!block) continue;
            block.parent = null;
            block.topLevel = true;
            if (!Number.isFinite(block.x)) block.x = 40;
            if (!Number.isFinite(block.y)) block.y = 40;
            blocks._addScript(id);
        }
        for (const id of uiIds) blocks.deleteBlock(id);
    }

    const target = vm.editingTarget && vm.editingTarget.isOriginal !== false ? vm.editingTarget : targets[0];
    if (!target) return;
    const flattened = flattenAst(ast);
    const blockIds = flattened.map(({node}) => `xratchui-${node.id}`);
    flattened.forEach(({node, depth}, index) => {
        const isContainer = containerTypes.has(node.type);
        const fields = {
            TYPE: {name: 'TYPE', value: node.type},
            CONTENT: {name: 'CONTENT', value: getField(node, node.type)},
            DEPTH: {name: 'DEPTH', value: String(Math.min(20, depth))},
            SPACING: {name: 'SPACING', value: String(node.props?.spacing ?? 12)},
            PROPS: {name: 'PROPS', value: JSON.stringify({...node.props, __xratchId: node.id})}
        };
        target.blocks.createBlock({
            id: blockIds[index],
            opcode: isContainer ? 'xratchui_container' : 'xratchui_component',
            next: blockIds[index + 1] || null,
            parent: index ? blockIds[index - 1] : null,
            inputs: {},
            fields,
            shadow: false,
            topLevel: index === 0,
            x: index === 0 ? 40 : 0,
            y: index === 0 ? 40 : 0
        });
    });
    vm.emitWorkspaceUpdate?.();
};

const snapshotVM = vm => ({
    targets: (vm?.runtime?.targets || []).filter(target => target.isOriginal !== false).map(target => ({
        name: target.getName ? target.getName() : target.sprite?.name,
        isStage: Boolean(target.isStage),
        blocks: target.blocks?._blocks || {}
    }))
});

export const UIProjectProvider = ({children, projectId, vm}) => {
    const key = storageKey(projectId);
    const [ast, setAstState] = React.useState(() => {
        try {
            const stored = window.localStorage.getItem(key);
            return stored ? JSON.parse(stored) : createDefaultUIAst();
        } catch (error) {
            return createDefaultUIAst();
        }
    });
    const [blockDiagnostics, setBlockDiagnostics] = React.useState([]);
    const [uiBlocksPresent, setUIBlocksPresent] = React.useState(false);
    const astRef = React.useRef(ast);
    const hadUIBlocksRef = React.useRef(false);

    React.useEffect(() => {
        astRef.current = ast;
        try { window.localStorage.setItem(key, JSON.stringify(ast)); } catch (error) { /* storage may be disabled */ }
    }, [ast, key]);

    React.useEffect(() => {
        try {
            if (!vm?.extensionManager?.isExtensionLoaded?.('xratchui')) {
                vm?.extensionManager?.loadExtensionIdSync?.('xratchui');
            }
        } catch (error) {
            setBlockDiagnostics(previous => [...previous, {
                severity: 'error',
                opcode: 'xratchui_extension',
                message: `Could not load the built-in UI block extension: ${error.message}`
            }]);
        }
    }, [vm]);

    const setAst = React.useCallback(update => {
        const next = typeof update === 'function' ? update(astRef.current) : update;
        astRef.current = next;
        setAstState(next);
        try {
            syncAstToBlocks(vm, next);
        } catch (error) {
            setBlockDiagnostics(previous => [...previous, {
                severity: 'error',
                opcode: 'xratchui_sync',
                message: `Could not synchronize the UI Designer tree to Blockly: ${error.message}`
            }]);
        }
    }, [vm]);

    React.useEffect(() => {
        let timer = null;
        const refreshFromBlocks = () => {
            if (timer) clearTimeout(timer);
            timer = setTimeout(() => {
                const result = uiAstFromScratchProject(snapshotVM(vm));
                setBlockDiagnostics(result.diagnostics);
                if (result.ast) {
                    hadUIBlocksRef.current = true;
                    setUIBlocksPresent(true);
                    astRef.current = result.ast;
                    setAstState(result.ast);
                } else {
                    setUIBlocksPresent(false);
                    if (hadUIBlocksRef.current) {
                        hadUIBlocksRef.current = false;
                        const empty = createDefaultUIAst();
                        astRef.current = empty;
                        setAstState(empty);
                    }
                }
            }, 90);
        };
        vm?.addListener?.('workspaceUpdate', refreshFromBlocks);
        vm?.addListener?.('PROJECT_CHANGED', refreshFromBlocks);
        refreshFromBlocks();
        return () => {
            vm?.removeListener?.('workspaceUpdate', refreshFromBlocks);
            vm?.removeListener?.('PROJECT_CHANGED', refreshFromBlocks);
            if (timer) clearTimeout(timer);
        };
    }, [vm, key]);

    const value = React.useMemo(() => ({ast, setAst, blockDiagnostics, uiBlocksPresent}), [ast, setAst, blockDiagnostics, uiBlocksPresent]);
    return <UIProjectContext.Provider value={value}>{children}</UIProjectContext.Provider>;
};

export const useUIProject = () => {
    const context = React.useContext(UIProjectContext);
    if (!context) throw new Error('UIProjectProvider is missing.');
    return context;
};
