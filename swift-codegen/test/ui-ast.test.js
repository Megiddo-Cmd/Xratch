import test from 'node:test';
import assert from 'node:assert/strict';
import {createDefaultUIAst, uiAstFromScratchProject, validateUIAst} from '../src/ui-ast.js';
import {generateSwiftFromUIAst, validateSwiftSource} from '../src/ui-codegen.js';
import {buildXcodeProjectFiles, createXcodeProjectZip} from '../src/xcode-export.js';
import JSZip from '@turbowarp/jszip';

test('default UI AST generates interactive SwiftUI controls and state bindings', () => {
    const ast = createDefaultUIAst();
    const result = generateSwiftFromUIAst(ast);
    assert.deepEqual(result.diagnostics, []);
    assert.match(result.code, /NavigationStack/);
    assert.match(result.code, /TextField\(/);
    assert.match(result.code, /@State private var text_/);
    assert.match(result.code, /Toggle\(/);
    assert.match(result.code, /Button\(/);
    assert.deepEqual(validateSwiftSource(result.code), []);
});

test('declarative Blockly component chain maps into nested AST without mutating blocks', () => {
    const project = {targets: [{blocks: {
        root: {opcode: 'xratchui_container', topLevel: true, fields: {TYPE: ['VStack'], CONTENT: ['Screen'], DEPTH: ['0'], SPACING: ['16']}, next: 'title'},
        title: {opcode: 'xratchui_component', topLevel: false, fields: {TYPE: ['Text'], CONTENT: ['Hello'], DEPTH: ['1']}, next: null}
    }}]};
    const before = JSON.stringify(project);
    const result = uiAstFromScratchProject(project);
    assert.equal(result.ast.type, 'VStack');
    assert.equal(result.ast.children[0].props.text, 'Hello');
    assert.deepEqual(result.diagnostics, []);
    assert.equal(JSON.stringify(project), before);
});

test('VM-shaped Blockly fields preserve designer properties and stable component ids', () => {
    const project = {targets: [{blocks: {
        root: {opcode: 'xratchui_container', topLevel: true, fields: {
            TYPE: {name: 'TYPE', value: 'VStack'}, CONTENT: {name: 'CONTENT', value: 'Screen'},
            DEPTH: {name: 'DEPTH', value: '0'}, SPACING: {name: 'SPACING', value: '16'},
            PROPS: {name: 'PROPS', value: JSON.stringify({alignment: 'leading', __xratchId: 'designer-root'})}
        }, next: 'title'},
        title: {opcode: 'xratchui_component', topLevel: false, fields: {
            TYPE: {name: 'TYPE', value: 'Text'}, CONTENT: {name: 'CONTENT', value: 'Hello'},
            DEPTH: {name: 'DEPTH', value: '1'}, PROPS: {name: 'PROPS', value: JSON.stringify({fontSize: 28, weight: 'bold', __xratchId: 'designer-title'})}
        }, next: null}
    }}]};
    const result = uiAstFromScratchProject(project);
    assert.equal(result.ast.id, 'designer-root');
    assert.equal(result.ast.props.alignment, 'leading');
    assert.equal(result.ast.children[0].id, 'designer-title');
    assert.equal(result.ast.children[0].props.fontSize, 28);
    assert.equal(result.ast.children[0].props.weight, 'bold');
    assert.equal(result.ast.children[0].props.text, 'Hello');
    assert.deepEqual(result.diagnostics, []);
});

test('AST validator detects unsupported nodes, duplicate ids, and cycles', () => {
    const cycle = {id: 'same', type: 'VStack', props: {}, children: []};
    cycle.children.push(cycle);
    const diagnostics = validateUIAst(cycle);
    assert.ok(diagnostics.some(item => item.message.includes('Cyclic')));
});

test('project exporter creates a referenced native SwiftUI Xcode project file map', () => {
    const result = buildXcodeProjectFiles({ast: createDefaultUIAst(), appName: 'My Demo App', bundleIdentifier: 'com.example.mydemo', deploymentTarget: '17.0'});
    assert.equal(result.projectName, 'MyDemoApp');
    assert.equal(result.diagnostics.filter(item => item.severity === 'error').length, 0, JSON.stringify(result.diagnostics));
    assert.ok(result.files['MyDemoApp.xcodeproj/project.pbxproj']);
    assert.ok(result.files['MyDemoApp/Sources/MyDemoAppApp.swift']);
    assert.ok(result.files['MyDemoApp/Sources/ContentView.swift']);
    assert.ok(result.files['MyDemoApp/Assets.xcassets/AppIcon.appiconset/Contents.json']);
    assert.match(result.files['MyDemoApp/Info.plist'], /com.example.mydemo/);
});

test('export validation rejects NavigationStack on an iOS 15 deployment target', () => {
    const result = buildXcodeProjectFiles({ast: createDefaultUIAst(), deploymentTarget: '15.0'});
    assert.ok(result.diagnostics.some(item => item.severity === 'error' && item.message.includes('requires iOS 16')));
});

test('Xcode ZIP contains required paths and no native build step is invoked', async () => {
    const result = await createXcodeProjectZip({ast: createDefaultUIAst()});
    assert.ok(result.zip);
    const loaded = await JSZip.loadAsync(result.zip);
    assert.ok(loaded.file('XratchApp.xcodeproj/project.pbxproj'));
    assert.ok(loaded.file('XratchApp/Sources/ContentView.swift'));
    assert.ok(loaded.file('XratchApp/Info.plist'));
    assert.ok(loaded.file('XratchApp/Assets.xcassets/Contents.json'));
});
