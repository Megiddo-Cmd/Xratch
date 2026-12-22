import test from 'node:test';
import assert from 'node:assert/strict';
import {generateSwift} from '../src/index.js';

const project = blocks => ({targets: [{name: 'Sprite1', blocks}]});

test('generates SwiftUI Text for a Scratch say block with a text shadow', () => {
    const result = generateSwift(project({
        say: {opcode: 'looks_say', topLevel: true, inputs: {MESSAGE: [1, 'hello']}, next: null},
        hello: {opcode: 'text', shadow: true, fields: {TEXT: ['Hello, Xratch!', null]}}
    }));
    assert.match(result.code, /Text\(String\("Hello, Xratch!"\)\)/);
    assert.deepEqual(result.diagnostics, []);
});

test('converts nested arithmetic reporters without mutating the project', () => {
    const data = project({
        say: {opcode: 'looks_say', topLevel: true, inputs: {MESSAGE: [1, 'sum']}},
        sum: {opcode: 'operator_add', inputs: {NUM1: [1, 'three'], NUM2: [1, 'four']}},
        three: {opcode: 'math_number', shadow: true, fields: {NUM: ['3', null]}},
        four: {opcode: 'math_number', shadow: true, fields: {NUM: ['4', null]}}
    });
    const before = JSON.parse(JSON.stringify(data));
    const result = generateSwift(data);
    assert.match(result.code, /Text\(String\(\(3 \+ 4\)\)\)/);
    assert.deepEqual(result.diagnostics, []);
    assert.deepEqual(data, before);
});

test('reports unsupported blocks rather than silently dropping them', () => {
    const result = generateSwift(project({
        unknown: {opcode: 'apple_open_screen', topLevel: true, next: null}
    }));
    assert.match(result.code, /Unsupported: apple_open_screen/);
    assert.equal(result.diagnostics[0].opcode, 'apple_open_screen');
    assert.equal(result.diagnostics[0].severity, 'warning');
});

test('returns a useful empty-project preview', () => {
    const result = generateSwift({targets: []});
    assert.match(result.code, /Add a say block/);
    assert.deepEqual(result.diagnostics, []);
});
