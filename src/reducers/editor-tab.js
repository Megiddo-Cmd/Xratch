const ACTIVATE_TAB = 'scratch-gui/navigation/ACTIVATE_TAB';

// Constants use numbers to make it easier to work with react-tabs
const BLOCKS_TAB_INDEX = 0;
const COSTUMES_TAB_INDEX = 1;
const SOUNDS_TAB_INDEX = 2;
const UI_DESIGNER_TAB_INDEX = 3;
// Preview is now merged with UI Designer in the Stage slot; keep alias for compatibility.
const IOS_PREVIEW_TAB_INDEX = UI_DESIGNER_TAB_INDEX;
const SWIFT_TAB_INDEX = 4;
const XCODE_EXPORT_TAB_INDEX = 5;

const initialState = {
    activeTabIndex: BLOCKS_TAB_INDEX
};

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;
    switch (action.type) {
    case ACTIVATE_TAB:
        return Object.assign({}, state, {
            activeTabIndex: action.activeTabIndex
        });
    default:
        return state;
    }
};

const activateTab = function (tab) {
    return {
        type: ACTIVATE_TAB,
        activeTabIndex: tab
    };
};

export {
    reducer as default,
    initialState as editorTabInitialState,
    activateTab,
    BLOCKS_TAB_INDEX,
    COSTUMES_TAB_INDEX,
    SOUNDS_TAB_INDEX,
    UI_DESIGNER_TAB_INDEX,
    IOS_PREVIEW_TAB_INDEX,
    SWIFT_TAB_INDEX,
    XCODE_EXPORT_TAB_INDEX
};
