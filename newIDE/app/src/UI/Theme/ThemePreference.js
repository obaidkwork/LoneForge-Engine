// @flow

export const DEFAULT_THEME: 'Dark' = 'Dark';

export const normalizeThemeName = (themeName: ?string): 'Dark' | 'Light' =>
  themeName === 'Light' ||
  themeName === 'GDevelop default' ||
  themeName === 'GDevelop default Light'
    ? 'Light'
    : DEFAULT_THEME;

export const getCodeEditorThemeName = (themeName: ?string): string =>
  normalizeThemeName(themeName) === 'Light' ? 'vs' : 'vs-dark';
