const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');

const componentTypes = ['Text', 'Button', 'Image', 'TextField', 'Toggle', 'Slider', 'Spacer', 'Divider'];
const containerTypes = ['VStack', 'HStack', 'ZStack', 'List', 'ScrollView', 'NavigationStack', 'TabView'];
const modules = ['SwiftUI', 'Foundation', 'Combine', 'SwiftData', 'MapKit', 'Charts', 'Observation'];
const depths = Array.from({length: 21}, (value, index) => String(index));
const weights = ['regular', 'medium', 'semibold', 'bold', 'heavy', 'light'];
const colors = ['primary', 'secondary', 'accentColor', 'purple', 'indigo', 'pink', 'blue', 'green', 'orange', 'red'];
const options = values => values.map(value => ({text: value, value}));

class XratchUIBlocks {
    getInfo () {
        return {
            id: 'xratchui',
            name: 'SwiftUI',
            color1: '#5A00FF',
            color2: '#6E27E8',
            color3: '#4416B5',
            blocks: [
                // import
                {
                    opcode: 'import_module',
                    blockType: BlockType.COMMAND,
                    text: 'import [MODULE]',
                    arguments: {
                        MODULE: {type: ArgumentType.STRING, menu: 'modules', defaultValue: 'SwiftUI'}
                    }
                },
                '---',
                // 구조체 / 타입
                {
                    opcode: 'struct_def',
                    blockType: BlockType.COMMAND,
                    text: 'struct [NAME]: [PROTOCOL] {',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'ContentView'},
                        PROTOCOL: {type: ArgumentType.STRING, defaultValue: 'View'}
                    }
                },
                {
                    opcode: 'enum_def',
                    blockType: BlockType.COMMAND,
                    text: 'enum [NAME]: [RAW] {',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'Route'},
                        RAW: {type: ArgumentType.STRING, defaultValue: 'Hashable'}
                    }
                },
                {
                    opcode: 'protocol_def',
                    blockType: BlockType.COMMAND,
                    text: 'protocol [NAME] {',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'IdentifiableItem'}
                    }
                },
                {
                    opcode: 'extension_def',
                    blockType: BlockType.COMMAND,
                    text: 'extension [TYPE] {',
                    arguments: {
                        TYPE: {type: ArgumentType.STRING, defaultValue: 'ContentView'}
                    }
                },
                {
                    opcode: 'init_def',
                    blockType: BlockType.COMMAND,
                    text: 'init([PARAMS]) {',
                    arguments: {
                        PARAMS: {type: ArgumentType.STRING, defaultValue: ''}
                    }
                },
                '---',
                // @State / 프로퍼티 래퍼
                {
                    opcode: 'state_var',
                    blockType: BlockType.COMMAND,
                    text: '@State private var [NAME] = [VALUE]',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'count'},
                        VALUE: {type: ArgumentType.STRING, defaultValue: '0'}
                    }
                },
                {
                    opcode: 'binding_var',
                    blockType: BlockType.COMMAND,
                    text: '@Binding var [NAME]: [TYPE]',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'isPresented'},
                        TYPE: {type: ArgumentType.STRING, defaultValue: 'Bool'}
                    }
                },
                {
                    opcode: 'state_object',
                    blockType: BlockType.COMMAND,
                    text: '@StateObject private var [NAME] = [TYPE]()',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'store'},
                        TYPE: {type: ArgumentType.STRING, defaultValue: 'AppStore'}
                    }
                },
                {
                    opcode: 'observed_object',
                    blockType: BlockType.COMMAND,
                    text: '@ObservedObject var [NAME]: [TYPE]',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'model'},
                        TYPE: {type: ArgumentType.STRING, defaultValue: 'ViewModel'}
                    }
                },
                {
                    opcode: 'environment_var',
                    blockType: BlockType.COMMAND,
                    text: '@Environment(\\.[KEY]) private var [NAME]',
                    arguments: {
                        KEY: {type: ArgumentType.STRING, defaultValue: 'colorScheme'},
                        NAME: {type: ArgumentType.STRING, defaultValue: 'colorScheme'}
                    }
                },
                {
                    opcode: 'let_const',
                    blockType: BlockType.COMMAND,
                    text: 'let [NAME] = [VALUE]',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'title'},
                        VALUE: {type: ArgumentType.STRING, defaultValue: '"Xratch"'}
                    }
                },
                {
                    opcode: 'var_decl',
                    blockType: BlockType.COMMAND,
                    text: 'var [NAME]: [TYPE] = [VALUE]',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'message'},
                        TYPE: {type: ArgumentType.STRING, defaultValue: 'String'},
                        VALUE: {type: ArgumentType.STRING, defaultValue: '"Hello"'}
                    }
                },
                '---',
                // SwiftUI Layout & Component (linked with UI AST & drag-snap!)
                {
                    opcode: 'container',
                    blockType: BlockType.COMMAND,
                    text: '[TYPE](title: [CONTENT], spacing: [SPACING]) {  // depth: [DEPTH] props: [PROPS]',
                    arguments: {
                        TYPE: {type: ArgumentType.STRING, menu: 'containers', defaultValue: 'VStack'},
                        CONTENT: {type: ArgumentType.STRING, defaultValue: 'Screen'},
                        SPACING: {type: ArgumentType.STRING, defaultValue: '12'},
                        DEPTH: {type: ArgumentType.STRING, menu: 'depths', defaultValue: '0'},
                        PROPS: {type: ArgumentType.STRING, defaultValue: '{}'}
                    }
                },
                {
                    opcode: 'component',
                    blockType: BlockType.COMMAND,
                    text: '[TYPE]([CONTENT])  // depth: [DEPTH] props: [PROPS]',
                    arguments: {
                        TYPE: {type: ArgumentType.STRING, menu: 'components', defaultValue: 'Text'},
                        CONTENT: {type: ArgumentType.STRING, defaultValue: 'Hello, Xratch!'},
                        DEPTH: {type: ArgumentType.STRING, menu: 'depths', defaultValue: '1'},
                        PROPS: {type: ArgumentType.STRING, defaultValue: '{}'}
                    }
                },
                '---',
                // View Modifiers
                {
                    opcode: 'modifier_font',
                    blockType: BlockType.COMMAND,
                    text: '.font(.system(size: [SIZE], weight: .[WEIGHT]))',
                    arguments: {
                        SIZE: {type: ArgumentType.NUMBER, defaultValue: 17},
                        WEIGHT: {type: ArgumentType.STRING, menu: 'weights', defaultValue: 'semibold'}
                    }
                },
                {
                    opcode: 'modifier_color',
                    blockType: BlockType.COMMAND,
                    text: '.foregroundStyle(.[COLOR])',
                    arguments: {
                        COLOR: {type: ArgumentType.STRING, menu: 'colors', defaultValue: 'accentColor'}
                    }
                },
                {
                    opcode: 'modifier_padding',
                    blockType: BlockType.COMMAND,
                    text: '.padding([VALUE])',
                    arguments: {
                        VALUE: {type: ArgumentType.NUMBER, defaultValue: 16}
                    }
                },
                {
                    opcode: 'modifier_background',
                    blockType: BlockType.COMMAND,
                    text: '.background(.[COLOR])',
                    arguments: {
                        COLOR: {type: ArgumentType.STRING, menu: 'colors', defaultValue: 'purple'}
                    }
                },
                {
                    opcode: 'modifier_corner',
                    blockType: BlockType.COMMAND,
                    text: '.clipShape(RoundedRectangle(cornerRadius: [RADIUS]))',
                    arguments: {
                        RADIUS: {type: ArgumentType.NUMBER, defaultValue: 16}
                    }
                },
                {
                    opcode: 'modifier_shadow',
                    blockType: BlockType.COMMAND,
                    text: '.shadow(radius: [RADIUS])',
                    arguments: {
                        RADIUS: {type: ArgumentType.NUMBER, defaultValue: 12}
                    }
                },
                {
                    opcode: 'modifier_frame',
                    blockType: BlockType.COMMAND,
                    text: '.frame(width: [WIDTH], height: [HEIGHT])',
                    arguments: {
                        WIDTH: {type: ArgumentType.STRING, defaultValue: 'nil'},
                        HEIGHT: {type: ArgumentType.STRING, defaultValue: 'nil'}
                    }
                },
                '---',
                // Flow / func
                {
                    opcode: 'func_def',
                    blockType: BlockType.COMMAND,
                    text: 'func [NAME]([PARAMS]) -> [RET] {',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'handleTap'},
                        PARAMS: {type: ArgumentType.STRING, defaultValue: ''},
                        RET: {type: ArgumentType.STRING, defaultValue: 'Void'}
                    }
                },
                {
                    opcode: 'if_block',
                    blockType: BlockType.COMMAND,
                    text: 'if [CONDITION] {',
                    arguments: {
                        CONDITION: {type: ArgumentType.STRING, defaultValue: 'isEnabled'}
                    }
                },
                {
                    opcode: 'for_each',
                    blockType: BlockType.COMMAND,
                    text: 'ForEach([ITEMS], id: \\.self) { [VAR] in',
                    arguments: {
                        ITEMS: {type: ArgumentType.STRING, defaultValue: 'items'},
                        VAR: {type: ArgumentType.STRING, defaultValue: 'item'}
                    }
                },
                {
                    opcode: 'switch_block',
                    blockType: BlockType.COMMAND,
                    text: 'switch [VALUE] {',
                    arguments: {
                        VALUE: {type: ArgumentType.STRING, defaultValue: 'state'}
                    }
                }
            ],
            menus: {
                modules: {acceptReporters: false, items: options(modules)},
                containers: {acceptReporters: false, items: options(containerTypes)},
                components: {acceptReporters: false, items: options(componentTypes)},
                depths: {acceptReporters: false, items: options(depths)},
                weights: {acceptReporters: false, items: options(weights)},
                colors: {acceptReporters: false, items: options(colors)}
            }
        };
    }

    getPrimitives () {
        const noop = () => {};
        return {
            xratchui_import_module: noop,
            xratchui_struct_def: noop,
            xratchui_enum_def: noop,
            xratchui_protocol_def: noop,
            xratchui_extension_def: noop,
            xratchui_init_def: noop,
            xratchui_state_var: noop,
            xratchui_binding_var: noop,
            xratchui_state_object: noop,
            xratchui_observed_object: noop,
            xratchui_environment_var: noop,
            xratchui_let_const: noop,
            xratchui_var_decl: noop,
            xratchui_container: noop,
            xratchui_component: noop,
            xratchui_modifier_font: noop,
            xratchui_modifier_color: noop,
            xratchui_modifier_padding: noop,
            xratchui_modifier_background: noop,
            xratchui_modifier_corner: noop,
            xratchui_modifier_shadow: noop,
            xratchui_modifier_frame: noop,
            xratchui_func_def: noop,
            xratchui_if_block: noop,
            xratchui_for_each: noop,
            xratchui_switch_block: noop
        };
    }
}

module.exports = XratchUIBlocks;
