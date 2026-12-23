const categorySeparator = '<sep gap="28"/>';
const xmlOpen = '<xml style="display: none">';
const xmlClose = '</xml>';

/**
 * Xratch Swift/SwiftUI-only toolbox XML.
 * All legacy Scratch categories (Motion, Looks, Sound, Events, Control, Sensing, Operators, Variables, My Blocks)
 * have been replaced with Swift language categories: import, 구조체, @State, SwiftUI View, Modifier, Flow / func.
 */
const swiftImportCategory = () => `
    <category name="import" id="swiftImport" colour="#5A00FF" secondaryColour="#3E00B8">
        <block type="xratchui_import_module"><field name="MODULE">SwiftUI</field></block>
        <block type="xratchui_import_module"><field name="MODULE">Foundation</field></block>
        <block type="xratchui_import_module"><field name="MODULE">Combine</field></block>
        <block type="xratchui_import_module"><field name="MODULE">SwiftData</field></block>
        <block type="xratchui_import_module"><field name="MODULE">MapKit</field></block>
        <block type="xratchui_import_module"><field name="MODULE">Charts</field></block>
        <block type="xratchui_import_module"><field name="MODULE">Observation</field></block>
    </category>
`;

const swiftStructCategory = () => `
    <category name="구조체" id="swiftStruct" colour="#7C2DFF" secondaryColour="#5417B8">
        <block type="xratchui_struct_def"></block>
        <block type="xratchui_enum_def"></block>
        <block type="xratchui_protocol_def"></block>
        <block type="xratchui_extension_def"></block>
        <block type="xratchui_init_def"></block>
    </category>
`;

const swiftStateCategory = () => `
    <category name="@State" id="swiftState" colour="#9B26FF" secondaryColour="#6B14B8">
        <block type="xratchui_state_var"></block>
        <block type="xratchui_binding_var"></block>
        <block type="xratchui_state_object"></block>
        <block type="xratchui_observed_object"></block>
        <block type="xratchui_environment_var"></block>
        <block type="xratchui_let_const"></block>
        <block type="xratchui_var_decl"></block>
    </category>
`;

const swiftViewCategory = () => `
    <category name="SwiftUI View" id="swiftView" colour="#6D28D9" secondaryColour="#4C1D95">
        <block type="xratchui_container"><field name="TYPE">NavigationStack</field><field name="CONTENT">Home</field></block>
        <block type="xratchui_container"><field name="TYPE">VStack</field><field name="CONTENT">Stack</field></block>
        <block type="xratchui_container"><field name="TYPE">HStack</field><field name="CONTENT">Row</field></block>
        <block type="xratchui_container"><field name="TYPE">ZStack</field><field name="CONTENT">Overlay</field></block>
        <block type="xratchui_container"><field name="TYPE">List</field><field name="CONTENT">List</field></block>
        <block type="xratchui_container"><field name="TYPE">ScrollView</field><field name="CONTENT">Scroll</field></block>
        <block type="xratchui_container"><field name="TYPE">TabView</field><field name="CONTENT">Tabs</field></block>
        <block type="xratchui_component"><field name="TYPE">Text</field><field name="CONTENT">Hello, Xratch!</field></block>
        <block type="xratchui_component"><field name="TYPE">Button</field><field name="CONTENT">Tap me</field></block>
        <block type="xratchui_component"><field name="TYPE">Image</field><field name="CONTENT">star</field></block>
        <block type="xratchui_component"><field name="TYPE">TextField</field><field name="CONTENT">Enter text</field></block>
        <block type="xratchui_component"><field name="TYPE">Toggle</field><field name="CONTENT">Enabled</field></block>
        <block type="xratchui_component"><field name="TYPE">Slider</field><field name="CONTENT">Value</field></block>
        <block type="xratchui_component"><field name="TYPE">Spacer</field><field name="CONTENT"></field></block>
        <block type="xratchui_component"><field name="TYPE">Divider</field><field name="CONTENT"></field></block>
    </category>
`;

const swiftModifierCategory = () => `
    <category name="Modifier" id="swiftModifier" colour="#A21CAF" secondaryColour="#701A75">
        <block type="xratchui_modifier_font"></block>
        <block type="xratchui_modifier_color"></block>
        <block type="xratchui_modifier_padding"></block>
        <block type="xratchui_modifier_background"></block>
        <block type="xratchui_modifier_corner"></block>
        <block type="xratchui_modifier_shadow"></block>
        <block type="xratchui_modifier_frame"></block>
    </category>
`;

const swiftFlowCategory = () => `
    <category name="Flow / func" id="swiftFlow" colour="#4F46E5" secondaryColour="#312E81">
        <block type="xratchui_func_def"></block>
        <block type="xratchui_if_block"></block>
        <block type="xratchui_for_each"></block>
        <block type="xratchui_switch_block"></block>
    </category>
`;

const makeToolboxXML = function (
    _isInitialSetup,
    _isStage = true,
    _targetId,
    categoriesXML = []
) {
    const everything = [
        xmlOpen,
        swiftImportCategory(), categorySeparator,
        swiftStructCategory(), categorySeparator,
        swiftStateCategory(), categorySeparator,
        swiftViewCategory(), categorySeparator,
        swiftModifierCategory(), categorySeparator,
        swiftFlowCategory()
    ];

    // Keep any explicitly loaded SwiftUI extension category except duplicate xratchui dump.
    for (const extensionCategory of categoriesXML) {
        if (extensionCategory && extensionCategory.id !== 'xratchui') {
            everything.push(categorySeparator, extensionCategory.xml);
        }
    }

    everything.push(xmlClose);
    return everything.join('\n');
};

export default makeToolboxXML;
