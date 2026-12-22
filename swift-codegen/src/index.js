const arithmetic = {
    operator_add: '+',
    operator_subtract: '-',
    operator_multiply: '*',
    operator_divide: '/'
};

const quoteSwift = value => JSON.stringify(String(value));

const fieldValue = (block, name) => {
    const field = block?.fields?.[name];
    return Array.isArray(field) ? field[0] : field;
};

const inputBlock = (block, name, blocks) => {
    const input = block?.inputs?.[name];
    if (!Array.isArray(input)) return null;
    const candidates = Array.isArray(input[1]) ? input[1] : [input[1], input[2]];
    for (const candidate of candidates) {
        if (typeof candidate === 'string' && blocks[candidate]) return blocks[candidate];
    }
    return null;
};

const literal = block => {
    if (!block) return null;
    if (block.opcode === 'math_number') return fieldValue(block, 'NUM') ?? '0';
    if (block.opcode === 'text') return fieldValue(block, 'TEXT') ?? '';
    if (block.opcode === 'colour_picker') return fieldValue(block, 'COLOUR') ?? '#7657E8';
    return null;
};

const expression = (block, blocks, diagnostics, seen = new Set()) => {
    if (!block) return '""';
    if (seen.has(block)) {
        diagnostics.push({severity: 'error', opcode: block.opcode, message: 'Cyclic reporter input is not supported.'});
        return '0';
    }
    seen.add(block);
    const value = literal(block);
    if (value !== null) {
        seen.delete(block);
        return typeof value === 'number' || (block.opcode === 'math_number' && /^-?(?:\d+\.?\d*|\.\d+)$/.test(String(value)))
            ? String(value)
            : quoteSwift(value);
    }
    if (Object.hasOwn(arithmetic, block.opcode)) {
        const left = expression(inputBlock(block, 'NUM1', blocks), blocks, diagnostics, seen);
        const right = expression(inputBlock(block, 'NUM2', blocks), blocks, diagnostics, seen);
        seen.delete(block);
        return `(${left} ${arithmetic[block.opcode]} ${right})`;
    }
    diagnostics.push({severity: 'warning', opcode: block.opcode, message: 'Reporter is not yet supported by Swift generation.'});
    seen.delete(block);
    return '0 /* unsupported reporter */';
};

/**
 * Generate an honest SwiftUI preview from a Scratch SB3 project object.
 * The input is read-only; VM execution is never started or changed.
 * @param {{targets?: Array<{name?: string, isStage?: boolean, blocks?: Record<string, object>}>}} project
 * @returns {{code: string, diagnostics: Array<{severity: string, opcode: string, message: string}>}}
 */
export const generateSwift = project => {
    const diagnostics = [];
    const views = [];
    for (const target of project?.targets ?? []) {
        const blocks = target.blocks ?? {};
        const scripts = Object.entries(blocks)
            .filter(([, block]) => block.topLevel && !block.shadow)
            .map(([id, block]) => ({id, block}));
        const rendered = [];
        for (const {id, block} of scripts) {
            let current = block;
            const visited = new Set();
            while (current && !visited.has(current)) {
                visited.add(current);
                if (current.opcode === 'looks_say' || current.opcode === 'looks_sayforsecs') {
                    const message = expression(inputBlock(current, 'MESSAGE', blocks), blocks, diagnostics);
                    rendered.push(`Text(String(${message}))`);
                } else if (!current.opcode.startsWith('event_')) {
                    diagnostics.push({
                        severity: 'warning',
                        opcode: current.opcode,
                        message: `Block ${current.opcode} is preserved in the project but has no SwiftUI mapping yet.`
                    });
                    rendered.push(`Text(${quoteSwift(`Unsupported: ${current.opcode}`)}).foregroundStyle(.secondary)`);
                }
                current = current.next ? blocks[current.next] : null;
            }
            if (current && visited.has(current)) {
                diagnostics.push({severity: 'error', opcode: block.opcode, message: `Cycle detected in script beginning at ${id}.`});
            }
        }
        if (rendered.length) views.push(...rendered);
    }
    const body = views.length ? views.join('\n            ') : 'Text("Add a say block to preview generated SwiftUI.").foregroundStyle(.secondary)';
    const code = [
        'import SwiftUI',
        '',
        'struct GeneratedContentView: View {',
        '    var body: some View {',
        '        VStack(alignment: .leading, spacing: 12) {',
        `            ${body}`,
        '        }',
        '        .padding()',
        '    }',
        '}',
        ''
    ].join('\n');
    return {code, diagnostics};
};

export {expression};
