// @flow
import { createMuiTheme } from '@material-ui/core/styles';
import { isLtr } from '../../Utils/i18n/RtlLanguages';
import LoneForgeLightTheme from './LoneForgeLightTheme';
import { DEFAULT_THEME, normalizeThemeName } from './ThemePreference';
import { themes } from './ThemeRegistry';
import { rtlMuiOverrides, smallScreenMuiOverrides } from './CreateTheme';

// Static stylesheets - always imported.
import 'react-virtualized/styles.css';
import './Global/Animation.css';
import './Global/EventsSheet.css';
import './Global/Snackbar.css';
import './Global/Markdown.css';
import './Global/Scrollbar.css';
import './Global/Mosaic.css';
import './Global/Table.css';
import './Global/Font.css';
import './Global/LoneForgeSkin.css';
import './Global/LoneForgeGlass.css';

import { loadPreferencesFromLocalStorage } from '../../MainFrame/Preferences/PreferencesProvider';

type Theme = $Exact<typeof LoneForgeLightTheme>;
export type GDevelopTheme = typeof LoneForgeLightTheme.gdevelopTheme;
type FullTheme = {| gdevelopTheme: GDevelopTheme, muiTheme: Object |};

export function getFullTheme({
  themeName,
  language,
  isMobile,
}: {|
  themeName: string,
  language: string,
  isMobile: boolean,
|}): FullTheme {
  const theme: Theme = themes[normalizeThemeName(themeName)];

  const ltr = isLtr(language);
  const { gdevelopTheme, muiThemeOptions } = theme;
  return {
    gdevelopTheme,
    muiTheme: createMuiTheme(
      muiThemeOptions,
      {
        ...(isMobile ? { overrides: smallScreenMuiOverrides } : {}),
      },
      { ...(ltr ? {} : { overrides: rtlMuiOverrides }) }
    ),
  };
}

/**
 * Return the window background color from the user's preferred theme
 * stored in localStorage. Falls back to the default theme if preferences
 * can't be read.
 */
export function getThemeWindowBackgroundColor(): string {
  try {
    const values = loadPreferencesFromLocalStorage();
    if (values && values.themeName) {
      const theme = getFullTheme({
        themeName: values.themeName,
        language: 'en',
        isMobile: true,
      });
      return theme.gdevelopTheme.surface.window.backgroundColor;
    }
  } catch {}
  return themes[DEFAULT_THEME].gdevelopTheme.surface.window.backgroundColor;
}
