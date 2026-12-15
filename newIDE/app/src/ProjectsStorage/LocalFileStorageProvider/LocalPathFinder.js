// @flow
import optionalRequire from '../../Utils/OptionalRequire';
const path = optionalRequire('path');

/**
 * Keep the default outside Windows Documents, which can be synced by OneDrive.
 */
export const findDefaultFolder = (electronApp: any): string => {
  return path.join(electronApp.getPath('home'), 'LoneForge Projects');
};

/** Return the workspace, not the eventual project-named child directory. */
export const findNewProjectParentFolder = (
  electronApp: any,
  defaultFolder: string | null
): string => {
  if (!defaultFolder) return findDefaultFolder(electronApp);
  try {
    const legacyDefault = path.join(
      electronApp.getPath('documents'),
      'GDevelop projects'
    );
    if (path.normalize(defaultFolder) === path.normalize(legacyDefault)) {
      return findDefaultFolder(electronApp);
    }
  } catch (error) {
    // Preserve an explicitly chosen folder if Documents is unavailable.
  }
  return defaultFolder;
};
