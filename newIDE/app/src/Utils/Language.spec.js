// @flow
import {
  getInitialPreferences,
  loadPreferencesFromLocalStorage,
} from '../MainFrame/Preferences/PreferencesProvider';
import { getBrowserLanguageOrLocale } from './Language';

jest.mock('./Language', () => ({
  ...jest.requireActual('./Language'),
  getBrowserLanguageOrLocale: jest.fn(() => 'es_ES'),
}));

describe('LoneForge editor language', () => {
  test('starts in English without looking up the browser locale', () => {
    expect(getInitialPreferences().language).toBe('en');
    expect(getBrowserLanguageOrLocale).not.toHaveBeenCalled();
  });

  test('migrates an older locale without clearing other preferences', () => {
    const originalStorage = Object.getOwnPropertyDescriptor(
      global,
      'localStorage'
    );
    const getItem = jest.fn(() =>
      JSON.stringify({
        language: 'fr_FR',
        use3DEditor: false,
        eventsSheetZoomLevel: 2,
      })
    );
    Object.defineProperty(global, 'localStorage', {
      configurable: true,
      value: { getItem },
    });
    try {
      expect(loadPreferencesFromLocalStorage()).toMatchObject({
        language: 'en',
        use3DEditor: false,
        eventsSheetZoomLevel: 2,
      });
      expect(getItem).toHaveBeenCalledWith('gd-preferences');
    } finally {
      if (originalStorage) {
        Object.defineProperty(global, 'localStorage', originalStorage);
      } else {
        Reflect.deleteProperty(global, 'localStorage');
      }
    }
  });
});
