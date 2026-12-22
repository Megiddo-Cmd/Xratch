const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');

const componentTypes = ['Text', 'Button', 'Image', 'TextField', 'Toggle', 'Slider', 'Spacer', 'Divider'];
const containerTypes = ['VStack', 'HStack', 'ZStack', 'List', 'ScrollView', 'NavigationStack', 'TabView'];
const depths = Array.from({length: 21}, (value, index) => String(index));
const options = values => values.map(value => ({text: value, value}));

class XratchUIBlocks {
    getInfo () {
        return {
            id: 'xratchui',
            name: 'SwiftUI',
            color1: '#7657E8',
            color2: '#6042CB',
            color3: '#4E32B2',
            blocks: [
                {
                    opcode: 'container',
                    blockType: BlockType.COMMAND,
                    text: 'UI container [TYPE] title [CONTENT] depth [DEPTH] spacing [SPACING] properties [PROPS]',
                    arguments: {
                        TYPE: {type: ArgumentType.STRING, menu: 'containers', defaultValue: 'VStack'},
                        CONTENT: {type: ArgumentType.STRING, defaultValue: 'Screen'},
                        DEPTH: {type: ArgumentType.STRING, menu: 'depths', defaultValue: '0'},
                        SPACING: {type: ArgumentType.STRING, defaultValue: '12'},
                        PROPS: {type: ArgumentType.STRING, defaultValue: '{}'}
                    }
                },
                {
                    opcode: 'component',
                    blockType: BlockType.COMMAND,
                    text: 'UI component [TYPE] content [CONTENT] depth [DEPTH] properties [PROPS]',
                    arguments: {
                        TYPE: {type: ArgumentType.STRING, menu: 'components', defaultValue: 'Text'},
                        CONTENT: {type: ArgumentType.STRING, defaultValue: 'Hello, Xratch!'},
                        DEPTH: {type: ArgumentType.STRING, menu: 'depths', defaultValue: '1'},
                        PROPS: {type: ArgumentType.STRING, defaultValue: '{}'}
                    }
                }
            ],
            menus: {
                containers: {acceptReporters: false, items: options(containerTypes)},
                components: {acceptReporters: false, items: options(componentTypes)},
                depths: {acceptReporters: false, items: options(depths)}
            }
        };
    }

    getPrimitives () {
        return {
            xratchui_container: () => {},
            xratchui_component: () => {}
        };
    }
}

module.exports = XratchUIBlocks;
