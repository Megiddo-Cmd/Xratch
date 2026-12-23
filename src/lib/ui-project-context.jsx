import React from 'react';
import {containerTypes, createDefaultUIAst, uiAstFromScratchProject} from '../../swift-codegen/src/ui-ast.js';

const UIProjectContext = React.createContext(null);
const storageKey = id => `xratch.uiAst.v1.${String(id || 'local')}`;
const deviceStorageKey = 'xratch.simulator.device.v1';
const isUIBlock = block => String(block?.opcode || '').startsWith('xratchui_');

export const SIMULATOR_DEVICES = [
    {id: 'iphone-16-pro', label: 'iPhone 16 Pro', width: 393, height: 852, kind: 'iphone'},
    {id: 'iphone-se', label: 'iPhone SE', width: 375, height: 667, kind: 'iphone-se'},
    {id: 'iphone-16-pro-max', label: 'iPhone 16 Pro Max', width: 440, height: 956, kind: 'iphone'},
    {id: 'ipad-air', label: 'iPad (세로)', width: 768, height: 1024, kind: 'ipad'},
    {id: 'ipad-landscape', label: 'iPad (가로)', width: 1024, height: 768, kind: 'ipad'}
];

export const getSimulatorDevice = id => SIMULATOR_DEVICES.find(device => device.id === id) || SIMULATOR_DEVICES[0];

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
    const [selectedId, setSelectedId] = React.useState(ast.id);
    const [deviceId, setDeviceIdState] = React.useState(() => {
        try {
            const saved = window.localStorage.getItem(deviceStorageKey);
            return saved ? getSimulatorDevice(saved).id : SIMULATOR_DEVICES[0].id;
        } catch (error) {
            return SIMULATOR_DEVICES[0].id;
        }
    });
    const [appearance, setAppearance] = React.useState('light');
    const [studioMode, setStudioMode] = React.useState('design');
    const [lastPlacementNotice, setLastPlacementNotice] = React.useState(null);
    const [blockDiagnostics, setBlockDiagnostics] = React.useState([]);
    const [uiBlocksPresent, setUIBlocksPresent] = React.useState(false);
    const astRef = React.useRef(ast);
    const hadUIBlocksRef = React.useRef(false);
    const suppressBlockRefreshUntilRef = React.useRef(0);

    React.useEffect(() => {
        astRef.current = ast;
        try { window.localStorage.setItem(key, JSON.stringify(ast)); } catch (error) { /* storage may be disabled */ }
    }, [ast, key]);

    const setDeviceId = React.useCallback(nextId => {
        const resolved = getSimulatorDevice(nextId).id;
        setDeviceIdState(resolved);
        try { window.localStorage.setItem(deviceStorageKey, resolved); } catch (error) { /* storage may be disabled */ }
    }, []);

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
        if (!next || next === astRef.current) return;
        astRef.current = next;
        setAstState(next);
        try {
            suppressBlockRefreshUntilRef.current = Date.now() + 260;
            syncAstToBlocks(vm, next);
            setUIBlocksPresent(true);
            hadUIBlocksRef.current = true;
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
            if (Date.now() < suppressBlockRefreshUntilRef.current) return;
            if (timer) clearTimeout(timer);
            timer = setTimeout(() => {
                if (Date.now() < suppressBlockRefreshUntilRef.current) return;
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

    const value = React.useMemo(() => ({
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
    }), [
        ast,
        setAst,
        selectedId,
        deviceId,
        setDeviceId,
        appearance,
        studioMode,
        lastPlacementNotice,
        blockDiagnostics,
        uiBlocksPresent
    ]);
    return <UIProjectContext.Provider value={value}>{children}</UIProjectContext.Provider>;
};

export const useUIProject = () => {
    const context = React.useContext(UIProjectContext);
    if (!context) throw new Error('UIProjectProvider is missing.');
    return context;
};
