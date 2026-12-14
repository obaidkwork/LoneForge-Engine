// @flow
import { getFullTheme } from '.';
import { themes } from './ThemeRegistry';
import { getCodeEditorThemeName, normalizeThemeName } from './ThemePreference';

describe('LoneForge themes', () => {
  test('offers only Dark and Light, with solid amber actions and square controls', () => {
    expect(Object.keys(themes)).toEqual(['Dark', 'Light']);
    for (const themeName of ['Dark', 'Light']) {
      const { muiTheme, gdevelopTheme } = getFullTheme({ themeName, language: 'en', isMobile: false });
      expect(muiTheme.shape.borderRadius).toBe(0);
      expect(muiTheme.palette.primary.main.toUpperCase()).toBe('#FBA02A');
      expect(muiTheme.palette.primary.contrastText).toBe('#202020');
      expect(gdevelopTheme.logo.src).toBe('res/loneforge-wide-' + themeName.toLowerCase() + '.svg');
    }
  });

  test('maps supported legacy choices and does not keep a separate Monaco theme', () => {
    expect(normalizeThemeName('GDevelop default Light')).toBe('Light');
    expect(normalizeThemeName('Nord')).toBe('Dark');
    expect(normalizeThemeName('constructor')).toBe('Dark');
    expect(getCodeEditorThemeName('Dark')).toBe('vs-dark');
    expect(getCodeEditorThemeName('Light')).toBe('vs');
  });
});
