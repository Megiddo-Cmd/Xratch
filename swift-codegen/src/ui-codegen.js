import {validateUIAst} from './ui-ast.js';

const swiftString = value => JSON.stringify(String(value ?? ''));
const numeric = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const identifier = (value, index) => `${String(value || 'control').replace(/[^a-zA-Z0-9_]/g, '_').replace(/^[^a-zA-Z_]/, '_')}_${index}`;

export const generateSwiftFromUIAst = ast => {
    const diagnostics = validateUIAst(ast);
    if (diagnostics.some(item => item.severity === 'error')) return {code: '', diagnostics};
    const states = [];
    let controlIndex = 0;
    const indent = (text, spaces = 4) => text.split('\n').map(line => `${' '.repeat(spaces)}${line}`).join('\n');
    const childrenCode = (node, level) => (node.children || []).map(child => {
        let output = render(child, level + 1);
        if (node.type === 'TabView') {
            const label = child.props?.tabTitle || child.props?.title || child.type;
            output += `.tabItem { Text(${swiftString(label)}) }`;
        }
        return output;
    });
    const block = (type, contents, level, suffix = '') => `${type} {\n${contents.map(item => indent(item, (level + 1) * 4)).join('\n')}\n${' '.repeat(level * 4)}}${suffix}`;
    const render = (node, level = 2) => {
        const p = node.props || {};
        const children = childrenCode(node, level);
        switch (node.type) {
        case 'VStack': return block(`VStack(alignment: .${['leading', 'center', 'trailing'].includes(p.alignment) ? p.alignment : 'center'}, spacing: ${numeric(p.spacing, 12)})`, children, level);
        case 'HStack': return block(`HStack(alignment: .center, spacing: ${numeric(p.spacing, 12)})`, children, level);
        case 'ZStack': return block('ZStack(alignment: .center)', children, level);
        case 'Text': {
            const size = numeric(p.fontSize, 17);
            const weight = ['regular', 'medium', 'semibold', 'bold', 'heavy', 'light'].includes(p.weight) ? p.weight : 'regular';
            const align = ['leading', 'center', 'trailing'].includes(p.alignment) ? p.alignment : 'leading';
            return `Text(${swiftString(p.text || 'Text')}).font(.system(size: ${size}, weight: .${weight})).multilineTextAlignment(.${align})`;
        }
        case 'Button': {
            const title = p.title || 'Button';
            const style = p.style === 'plain' ? '.plain' : (p.style === 'bordered' ? '.bordered' : '.borderedProminent');
            return `Button(${swiftString(title)}) { }\n${' '.repeat(level * 4)}.buttonStyle(${style})`;
        }
        case 'Image': return `Image(systemName: ${swiftString(p.systemName || 'star')}).resizable().scaledToFit()`;
        case 'TextField': {
            const state = identifier('text', controlIndex++);
            states.push(`    @State private var ${state} = ""`);
            return `TextField(${swiftString(p.placeholder || 'Enter text')}, text: $${state}).textFieldStyle(.roundedBorder)`;
        }
        case 'Toggle': {
            const state = identifier('toggle', controlIndex++);
            states.push(`    @State private var ${state} = ${p.isOn === false ? 'false' : 'true'}`);
            return `Toggle(${swiftString(p.title || 'Toggle')}, isOn: $${state})`;
        }
        case 'Slider': {
            const state = identifier('slider', controlIndex++);
            const min = numeric(p.minimum, 0);
            const max = Math.max(min, numeric(p.maximum, 100));
            const value = Math.min(max, Math.max(min, numeric(p.value, (min + max) / 2)));
            states.push(`    @State private var ${state} = ${value}`);
            return `Slider(value: $${state}, in: ${min}...${max})`;
        }
        case 'List': return block('List', children, level);
        case 'ScrollView': return block('ScrollView', [block('VStack(alignment: .leading, spacing: 12)', children, level + 1)], level);
        case 'NavigationStack': return `${block('NavigationStack', children, level)}\n${' '.repeat(level * 4)}.navigationTitle(${swiftString(p.title || 'Home')})`;
        case 'TabView': return block('TabView', children, level);
        case 'Spacer': return `Spacer(minLength: ${numeric(p.minLength, 0)})`;
        case 'Divider': return 'Divider()';
        default:
            diagnostics.push({severity: 'error', path: node.id || node.type, message: `No SwiftUI generator exists for ${node.type}.`});
            return `Text(${swiftString(`Unsupported: ${node.type}`)}).foregroundStyle(.secondary)`;
        }
    };
    if (!ast) return {code: '', diagnostics: [{severity: 'error', path: 'root', message: 'UI AST is missing.'}]};
    const body = render(ast, 2);
    const stateBlock = states.length ? `${states.join('\n')}\n\n` : '';
    const code = [
        'import SwiftUI',
        '',
        'struct ContentView: View {',
        stateBlock.trimEnd(),
        '    var body: some View {',
        indent(body, 8),
        '    }',
        '}',
        ''
    ].filter((line, index, list) => line !== '' || list[index - 1] !== '').join('\n');
    return {code, diagnostics};
};

export const validateSwiftSource = source => {
    const diagnostics = [];
    const pairs = {'(': ')', '[': ']', '{': '}'};
    const stack = [];
    let inString = false;
    let escaped = false;
    for (let i = 0; i < source.length; i++) {
        const ch = source[i];
        if (inString) {
            if (escaped) escaped = false;
            else if (ch === '\\') escaped = true;
            else if (ch === '"') inString = false;
            continue;
        }
        if (ch === '"') { inString = true; continue; }
        if (pairs[ch]) stack.push({ch, index: i});
        else if (Object.values(pairs).includes(ch)) {
            const open = stack.pop();
            if (!open || pairs[open.ch] !== ch) diagnostics.push({severity: 'error', message: `Unmatched ${ch} at character ${i}.`});
        }
    }
    if (inString) diagnostics.push({severity: 'error', message: 'Unterminated string literal.'});
    if (stack.length) diagnostics.push({severity: 'error', message: `Unclosed ${stack[stack.length - 1].ch} delimiter.`});
    if (!source.includes('import SwiftUI')) diagnostics.push({severity: 'error', message: 'SwiftUI import is missing.'});
    return diagnostics;
};
