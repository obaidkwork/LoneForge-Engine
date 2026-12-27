// @flow
import * as React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { I18nProvider } from '@lingui/react';
import Changelog from '.';
import { getIntegratedEngineNotes } from './IntegratedEngineNotes';

jest.mock('../../Version', () => ({
  getIDEVersion: () => '5.7.290',
  getLoneForgeVersion: () => '0.1.0-preview.9',
}));
jest.mock('react-markdown', () => ({ children }) =>
  require('react').createElement('div', {}, children)
);
jest.mock('../../UI/Grid', () => ({
  Column: ({ children }) => require('react').createElement('div', {}, children),
}));
jest.mock('../../UI/Text', () => ({ children, displayAsListItem }) =>
  require('react').createElement(displayAsListItem ? 'li' : 'p', {}, children)
);
jest.mock('../../UI/PlaceholderLoader', () => () =>
  require('react').createElement('span', {}, 'Loading release notes')
);
jest.mock('../../UI/FlatButton', () => ({ label, onClick }) =>
  require('react').createElement('button', { onClick }, label)
);
jest.mock('../../Utils/Window', () => ({ openExternalURL: jest.fn() }));

const renderChangelog = async (currentOnly = false) => {
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(
      <I18nProvider language="en" catalogs={{ en: { messages: {} } }}>
        <Changelog currentOnly={currentOnly} />
      </I18nProvider>
    );
  });
  return renderer;
};

describe('LoneForge integrated engine release notes', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('shows actual LoneForge notes first and the attributed, integrated engine notes second', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        { tag_name: 'v0.1.0-preview.9', body: 'Current LoneForge release details' },
        { tag_name: 'v0.1.0-preview.8', body: 'Previous LoneForge release details' },
        { tag_name: 'v0.1.0-preview.10', draft: true, body: 'Private draft' },
      ],
    });
    const renderer = await renderChangelog(true);
    const view = JSON.stringify(renderer.toJSON());
    expect(view).toContain('Current LoneForge release details');
    expect(view).not.toContain('Previous LoneForge release details');
    expect(view).not.toContain('Private draft');
    expect(view).toContain('LoneForge engine improvements');
    expect(view.indexOf('Current LoneForge release details')).toBeLessThan(
      view.indexOf('LoneForge engine improvements')
    );
    expect(view).toContain('5.7.290');
    expect(view).toContain('0.1.0-preview.6');
    expect(view).toContain('Real-time scene editing');
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch.mock.calls[0][0]).toBe(
      'https://api.github.com/repos/obaidkwork/LoneForge-Engine/releases?per_page=100'
    );
    renderer.unmount();
  });

  test('keeps engine notes readable even when the release feed fails offline', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('offline'));
    const renderer = await renderChangelog();
    const view = JSON.stringify(renderer.toJSON());
    expect(view).toContain('Unable to load LoneForge release notes');
    expect(view).toContain('LoneForge engine improvements');
    expect(view).toContain('See object and layer effects directly');
    expect(view).toContain('View original upstream release notes');
    expect(global.fetch).toHaveBeenCalledTimes(1);
    renderer.unmount();
  });

  test('supports full release history without duplicating upstream notes', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        { tag_name: 'v0.1.0-preview.9', body: 'Current release' },
        { tag_name: 'v0.1.0-preview.8', body: 'Previous release' },
      ],
    });
    const renderer = await renderChangelog();
    const view = JSON.stringify(renderer.toJSON());
    expect(view).toContain('Current release');
    expect(view).toContain('Previous release');
    expect(view.match(/LoneForge engine improvements/g)).toHaveLength(1);
    renderer.unmount();
  });

  test('only describes the matching installed upstream version, without hosted features', () => {
    const notes = getIntegratedEngineNotes('5.7.290');
    expect(notes).not.toBeNull();
    expect(notes.source).toBe(
      'https://github.com/4ian/GDevelop/releases/tag/v5.7.290'
    );
    expect(JSON.stringify(notes.sections)).not.toMatch(/multiplayer|cloud builds|AI project|subscription/i);
    expect(getIntegratedEngineNotes('5.6.289')).toBeNull();
    expect(getIntegratedEngineNotes('5.7.291')).toBeNull();
  });
});
