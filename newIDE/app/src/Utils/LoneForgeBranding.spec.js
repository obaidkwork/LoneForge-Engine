// @flow

import {
  applyLoneForgeBrandingDefaults,
  getProjectFolderDisplayName,
} from './LoneForgeBranding';

import { applyLoneForgeSceneDefaults } from '../ProjectCreation/CreateProject';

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

  it('initializes a new scene with neutral grey without editing other scenes', () => {
    const project = gd.ProjectHelper.createNewGDJSProject();
    try {
      const existing = project.insertNewLayout('Existing', 0);
      existing.setBackgroundColor(19, 45, 62);
      const scene = project.insertNewLayout('New', 1);
      applyLoneForgeSceneDefaults(scene);
      expect([scene.getBackgroundColorRed(), scene.getBackgroundColorGreen(), scene.getBackgroundColorBlue()]).toEqual([128, 128, 128]);
      expect([existing.getBackgroundColorRed(), existing.getBackgroundColorGreen(), existing.getBackgroundColorBlue()]).toEqual([19, 45, 62]);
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
