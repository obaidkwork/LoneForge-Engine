// @flow

import {
  applyLoneForgeBrandingDefaults,
  getProjectFolderDisplayName,
} from './LoneForgeBranding';

const gd: libGDevelop = global.gd;

describe('LoneForge branding compatibility', () => {
  it('sets account-free defaults on a fresh project without changing the upstream schema', () => {
    const project = gd.ProjectHelper.createNewGDJSProject();
    try {
      applyLoneForgeBrandingDefaults(project);
      expect(
        project.getLoadingScreen().isGDevelopLogoShownDuringLoadingScreen()
      ).toBe(false);
      expect(project.getLoadingScreen().getMinDuration()).toBe(0);
      expect(project.getWatermark().isGDevelopWatermarkShown()).toBe(false);
    } finally {
      project.delete();
    }
  });

  it('uses a UI-only label for the upstream extension folder', () => {
    expect(getProjectFolderDisplayName('extension', 'GDevelop Store')).toBe(
      'Community Extensions'
    );
    expect(getProjectFolderDisplayName('layout', 'GDevelop Store')).toBe(
      'GDevelop Store'
    );
    expect(getProjectFolderDisplayName('extension', 'Custom')).toBe('Custom');
  });
});
