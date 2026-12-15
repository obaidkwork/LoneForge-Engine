// @flow

// Keep upstream project field names intact. Only new blank projects get these
// defaults; opening a project never rewrites its splash or watermark.
export const applyLoneForgeBrandingDefaults = (project: gdProject): void => {
  const loadingScreen = project.getLoadingScreen();
  loadingScreen.showGDevelopLogoDuringLoadingScreen(false);
  loadingScreen.setMinDuration(0);
  project.getWatermark().showGDevelopWatermark(false);
};

export const getProjectFolderDisplayName = (
  kind: string,
  storedName: string
): string =>
  kind === 'extension' && storedName === 'GDevelop Store'
    ? 'Community Extensions'
    : storedName;
