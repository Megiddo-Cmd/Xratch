const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');

const componentTypes = ['Text', 'Button', 'Image', 'TextField', 'Toggle', 'Slider', 'Spacer', 'Divider'];
const containerTypes = ['VStack', 'HStack', 'ZStack', 'List', 'ScrollView', 'NavigationStack', 'TabView'];
const modules = ['Foundation', 'Combine', 'SwiftData', 'MapKit', 'Charts', 'Observation', 'AVFoundation'];
const swiftTypes = ['String', 'Int', 'Double', 'Bool', '[String]', 'Color'];
const depths = Array.from({length: 21}, (value, index) => String(index));
const weights = ['regular', 'medium', 'semibold', 'bold', 'heavy', 'light'];
const colors = ['primary', 'secondary', 'accentColor', 'purple', 'indigo', 'pink', 'blue', 'green', 'orange', 'red'];
const options = values => values.map(value => ({text: value, value}));

class XratchUIBlocks {
    getInfo () {
        return {
            id: 'xratchui',
            name: 'SwiftUI',
            color1: '#6D28D9',
            color2: '#5B21B6',
            color3: '#4C1D95',
            blocks: [
                // import (hat-shaped + command-shaped)
                {
                    opcode: 'import_hat',
                    blockType: BlockType.HAT,
                    text: 'import [MODULE]',
                    arguments: {
                        MODULE: {type: ArgumentType.STRING, menu: 'modules', defaultValue: 'Foundation'}
                    }
                },
                {
                    opcode: 'import_module',
                    blockType: BlockType.COMMAND,
                    text: 'import [MODULE]',
                    arguments: {
                        MODULE: {type: ArgumentType.STRING, menu: 'modules', defaultValue: 'Foundation'}
                    }
                },
                '---',
                // 구조체 / 타입 (C-block wrapping shape!)
                {
                    opcode: 'struct_def',
                    blockType: BlockType.CONDITIONAL,
                    text: '구조체 [NAME] : [PROTOCOL]',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'ContentView'},
                        PROTOCOL: {type: ArgumentType.STRING, defaultValue: 'View'}
                    }
                },
                {
                    opcode: 'enum_def',
                    blockType: BlockType.CONDITIONAL,
                    text: '열거형 [NAME] : [RAW]',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'Route'},
                        RAW: {type: ArgumentType.STRING, defaultValue: 'Hashable'}
                    }
                },
                {
                    opcode: 'protocol_def',
                    blockType: BlockType.CONDITIONAL,
                    text: '프로토콜 [NAME]',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'Item'}
                    }
                },
                {
                    opcode: 'extension_def',
                    blockType: BlockType.CONDITIONAL,
                    text: '확장 [TYPE]',
                    arguments: {
                        TYPE: {type: ArgumentType.STRING, defaultValue: 'ContentView'}
                    }
                },
                {
                    opcode: 'init_def',
                    blockType: BlockType.CONDITIONAL,
                    text: '초기화 init([PARAMS])',
                    arguments: {
                        PARAMS: {type: ArgumentType.STRING, defaultValue: ''}
                    }
                },
                '---',
                // @State & Typed Variable blocks
                {
                    opcode: 'state_var',
                    blockType: BlockType.COMMAND,
                    text: '@State [NAME] : [VTYPE] = [VALUE]',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'count'},
                        VTYPE: {type: ArgumentType.STRING, menu: 'swiftTypes', defaultValue: 'Int'},
                        VALUE: {type: ArgumentType.STRING, defaultValue: '0'}
                    }
                },
                {
                    opcode: 'binding_var',
                    blockType: BlockType.COMMAND,
                    text: '@Binding [NAME] : [VTYPE]',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'isOn'},
                        VTYPE: {type: ArgumentType.STRING, menu: 'swiftTypes', defaultValue: 'Bool'}
                    }
                },
                {
                    opcode: 'let_const',
                    blockType: BlockType.COMMAND,
                    text: '상수 let [NAME] : [VTYPE] = [VALUE]',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'title'},
                        VTYPE: {type: ArgumentType.STRING, menu: 'swiftTypes', defaultValue: 'String'},
                        VALUE: {type: ArgumentType.STRING, defaultValue: '"Xratch"'}
                    }
                },
                '---',
                // SwiftUI Layout Container (C-block wrapping shape, clean simplified label!)
                {
                    opcode: 'container',
                    blockType: BlockType.CONDITIONAL,
                    text: '[TYPE] [CONTENT] 간격 [SPACING]',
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
                    text: '[TYPE] [CONTENT]',
                    arguments: {
                        TYPE: {type: ArgumentType.STRING, menu: 'components', defaultValue: 'Text'},
                        CONTENT: {type: ArgumentType.STRING, defaultValue: 'Hello, Xratch!'},
                        DEPTH: {type: ArgumentType.STRING, menu: 'depths', defaultValue: '1'},
                        PROPS: {type: ArgumentType.STRING, defaultValue: '{}'}
                    }
                },
                '---',
                // View Modifiers (simplified)
                {
                    opcode: 'modifier_font',
                    blockType: BlockType.COMMAND,
                    text: '글꼴 크기 [SIZE] 굵기 [WEIGHT]',
                    arguments: {
                        SIZE: {type: ArgumentType.NUMBER, defaultValue: 17},
                        WEIGHT: {type: ArgumentType.STRING, menu: 'weights', defaultValue: 'semibold'}
                    }
                },
                {
                    opcode: 'modifier_color',
                    blockType: BlockType.COMMAND,
                    text: '색상 [COLOR]',
                    arguments: {
                        COLOR: {type: ArgumentType.STRING, menu: 'colors', defaultValue: 'accentColor'}
                    }
                },
                {
                    opcode: 'modifier_padding',
                    blockType: BlockType.COMMAND,
                    text: '여백 [VALUE]',
                    arguments: {
                        VALUE: {type: ArgumentType.NUMBER, defaultValue: 16}
                    }
                },
                {
                    opcode: 'modifier_background',
                    blockType: BlockType.COMMAND,
                    text: '배경 [COLOR]',
                    arguments: {
                        COLOR: {type: ArgumentType.STRING, menu: 'colors', defaultValue: 'purple'}
                    }
                },
                {
                    opcode: 'modifier_corner',
                    blockType: BlockType.COMMAND,
                    text: '모서리 둥글게 [RADIUS]',
                    arguments: {
                        RADIUS: {type: ArgumentType.NUMBER, defaultValue: 16}
                    }
                },
                {
                    opcode: 'modifier_shadow',
                    blockType: BlockType.COMMAND,
                    text: '그림자 [RADIUS]',
                    arguments: {
                        RADIUS: {type: ArgumentType.NUMBER, defaultValue: 12}
                    }
                },
                '---',
                // Flow / func (C-block wrapping shape!)
                {
                    opcode: 'func_def',
                    blockType: BlockType.CONDITIONAL,
                    text: '함수 [NAME]([PARAMS]) -> [RET]',
                    arguments: {
                        NAME: {type: ArgumentType.STRING, defaultValue: 'handleTap'},
                        PARAMS: {type: ArgumentType.STRING, defaultValue: ''},
                        RET: {type: ArgumentType.STRING, defaultValue: 'Void'}
                    }
                },
                {
                    opcode: 'if_block',
                    blockType: BlockType.CONDITIONAL,
                    text: '만약 [CONDITION] 이라면',
                    arguments: {
                        CONDITION: {type: ArgumentType.STRING, defaultValue: 'isEnabled'}
                    }
                },
                {
                    opcode: 'for_each',
                    blockType: BlockType.CONDITIONAL,
                    text: '반복 [ITEMS] 마다 [VAR]',
                    arguments: {
                        ITEMS: {type: ArgumentType.STRING, defaultValue: 'items'},
                        VAR: {type: ArgumentType.STRING, defaultValue: 'item'}
                    }
                },
                {
                    opcode: 'switch_block',
                    blockType: BlockType.CONDITIONAL,
                    text: '선택 switch [VALUE]',
                    arguments: {
                        VALUE: {type: ArgumentType.STRING, defaultValue: 'state'}
                    }
                }
            ],
            menus: {
                modules: {acceptReporters: false, items: options(modules)},
                swiftTypes: {acceptReporters: false, items: options(swiftTypes)},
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
            xratchui_import_hat: noop,
            xratchui_import_module: noop,
            xratchui_struct_def: noop,
            xratchui_enum_def: noop,
            xratchui_protocol_def: noop,
            xratchui_extension_def: noop,
            xratchui_init_def: noop,
            xratchui_state_var: noop,
            xratchui_binding_var: noop,
            xratchui_let_const: noop,
            xratchui_container: noop,
            xratchui_component: noop,
            xratchui_modifier_font: noop,
            xratchui_modifier_color: noop,
            xratchui_modifier_padding: noop,
            xratchui_modifier_background: noop,
            xratchui_modifier_corner: noop,
            xratchui_modifier_shadow: noop,
            xratchui_func_def: noop,
            xratchui_if_block: noop,
            xratchui_for_each: noop,
            xratchui_switch_block: noop
        };
    }
}

module.exports = XratchUIBlocks;
