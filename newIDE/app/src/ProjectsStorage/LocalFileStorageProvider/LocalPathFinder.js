// @flow
import generateName from '../../Utils/NewNameGenerator';
import optionalRequire from '../../Utils/OptionalRequire';
const path = optionalRequire('path');
var fs = optionalRequire('fs-extra');

const findEmptyPath = (basePath: string) => {
  if (!path) return basePath;

  const folderName = generateName('My project', name => {
    try {
      fs.accessSync(path.join(basePath, name));
    } catch (ex) {
      return false;
    }
    return true;
  });

  return path.join(basePath, folderName);
};

/**
 * Keep the default outside Windows Documents, which can be synced by OneDrive.
 */
export const findDefaultFolder = (electronApp: any): string => {
  return path.join(electronApp.getPath('home'), 'LoneForge Projects');
};

/**
 * Returns the current workspace with a generated project name
 */
export const findEmptyPathInWorkspaceFolder = (
  electronApp: any,
  defaultFolder: string | null
): string => {
  let folder = defaultFolder;
  if (folder) {
    try {
      const legacyDefault = path.join(electronApp.getPath('documents'), 'GDevelop projects');
      if (path.normalize(folder) === path.normalize(legacyDefault)) folder = null;
    } catch (ex) {
      // Preserve an explicitly chosen folder if Documents is unavailable.
    }
  }
  if (!folder) folder = findDefaultFolder(electronApp);
  return findEmptyPath(folder);
};
