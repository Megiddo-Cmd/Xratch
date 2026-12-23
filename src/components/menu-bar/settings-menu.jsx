import PropTypes from 'prop-types';
import React from 'react';

import LanguageMenu from './language-menu.jsx';
import MenuBarMenu from './menu-bar-menu.jsx';
import {MenuItem, MenuSection} from '../menu/menu.jsx';
import MenuLabel from './tw-menu-label.jsx';
import {
    loadXratchPreferences,
    saveXratchPreferences,
    subscribeXratchPreferences
} from '../../lib/xratch-preferences.js';

import menuBarStyles from './menu-bar.css';
import styles from './settings-menu.css';

import dropdownCaret from './dropdown-caret.svg';
import settingsIcon from './icon--settings.svg';

/**
 * Language, Readability & Dark/Light Mode menu in Cosmic Apple glass style.
 */
const SettingsMenu = ({
    canChangeLanguage,
    isRtl,
    onRequestClose,
    onRequestOpen,
    settingsMenuOpen
}) => {
    const [prefs, setPrefs] = React.useState(() => loadXratchPreferences());
    React.useEffect(() => subscribeXratchPreferences(next => setPrefs(next)), []);

    const togglePref = key => {
        const next = saveXratchPreferences({...prefs, [key]: !prefs[key]});
        setPrefs(next);
    };

    const toggleColorMode = () => {
        const next = saveXratchPreferences({
            ...prefs,
            colorMode: prefs.colorMode === 'light' ? 'dark' : 'light'
        });
        setPrefs(next);
    };

    return (
        <MenuLabel
            open={settingsMenuOpen}
            onOpen={onRequestOpen}
            onClose={onRequestClose}
        >
            <img
                src={settingsIcon}
                draggable={false}
                width={20}
                height={20}
            />
            <span className={styles.dropdownLabel}>{'언어'}</span>
            <img
                src={dropdownCaret}
                draggable={false}
                width={8}
                height={5}
            />
            <MenuBarMenu
                className={`${menuBarStyles.menuBarMenu} ${styles.cosmicAppleMenu}`}
                open={settingsMenuOpen}
                place={isRtl ? 'left' : 'right'}
            >
                <MenuSection>
                    {canChangeLanguage ? <LanguageMenu onRequestCloseSettings={onRequestClose} /> : null}
                </MenuSection>
                <MenuSection>
                    <MenuItem onClick={toggleColorMode}>
                        <div className={styles.option}>
                            <span className={styles.appleToggleDot}>{prefs.colorMode === 'light' ? '☀' : '☾'}</span>
                            <span className={styles.themeLabel}>{'화면 모드'}</span>
                            <small className={styles.prefBadge}>{prefs.colorMode === 'light' ? 'LIGHT' : 'DARK'}</small>
                        </div>
                    </MenuItem>
                    <MenuItem onClick={() => togglePref('autoTranslateBlocks')}>
                        <div className={styles.option}>
                            <span className={styles.appleToggleDot}>{prefs.autoTranslateBlocks ? '●' : '○'}</span>
                            <span className={styles.themeLabel}>{'블록명 자동 번역'}</span>
                            <small className={styles.prefBadge}>{prefs.autoTranslateBlocks ? 'ON' : 'OFF'}</small>
                        </div>
                    </MenuItem>
                    <MenuItem onClick={() => togglePref('readabilityMode')}>
                        <div className={styles.option}>
                            <span className={styles.appleToggleDot}>{prefs.readabilityMode ? '●' : '○'}</span>
                            <span className={styles.themeLabel}>{'가독성 모드'}</span>
                            <small className={styles.prefBadge}>{prefs.readabilityMode ? 'ON' : 'OFF'}</small>
                        </div>
                    </MenuItem>
                    <MenuItem onClick={() => togglePref('lowGlassMode')}>
                        <div className={styles.option}>
                            <span className={styles.appleToggleDot}>{prefs.lowGlassMode ? '●' : '○'}</span>
                            <span className={styles.themeLabel}>{'글래스 절약 (메모리)'}</span>
                            <small className={styles.prefBadge}>{prefs.lowGlassMode ? 'ON' : 'OFF'}</small>
                        </div>
                    </MenuItem>
                </MenuSection>
            </MenuBarMenu>
        </MenuLabel>
    );
};

SettingsMenu.propTypes = {
    canChangeLanguage: PropTypes.bool,
    isRtl: PropTypes.bool,
    onRequestClose: PropTypes.func,
    onRequestOpen: PropTypes.func,
    settingsMenuOpen: PropTypes.bool
};

export default SettingsMenu;
