import {Theme} from '../lib/themes';

const SET_THEME = 'scratch-gui/theme/SET_THEME';

const forceDarkTheme = theme => {
    const base = theme || Theme.light;
    return Theme.create({
        accent: 'purple',
        gui: 'dark',
        blocks: base.blocks || 'dark'
    });
};

const initialState = {
    theme: forceDarkTheme()
};

const reducer = (state = initialState, action) => {
    switch (action.type) {
    case SET_THEME:
        return {...state, theme: forceDarkTheme(action.theme)};
    default:
        return state;
    }
};

const setTheme = theme => ({
    type: SET_THEME,
    theme: forceDarkTheme(theme)
});

export {
    reducer as default,
    initialState as themeInitialState,
    setTheme
};
