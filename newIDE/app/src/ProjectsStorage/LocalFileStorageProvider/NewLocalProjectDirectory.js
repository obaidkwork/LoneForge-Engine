// @flow
import optionalRequire from '../../Utils/OptionalRequire';

const fs = optionalRequire('fs-extra');
const path = optionalRequire('path');
const windowsDeviceName = /^(?:con|prn|aux|nul|clock\$|conin\$|conout\$|com[1-9¹²³]|lpt[1-9¹²³])(?:\s*\.|$)/i;

export const getNewLocalProjectBaseName = (name: string): string => {
  const safeName = name
    // eslint-disable-next-line no-control-regex
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
    .replace(/[\uD800-\uDBFF]$/, '')
    .replace(/[. ]+$/, '');
  if (!safeName) return 'New project';
  return windowsDeviceName.test(safeName) ? '_' + safeName : safeName;
};

export const reserveNewLocalProjectFile = async (
  parentFolder: string,
  projectName: string
): Promise<string> => {
  if (!fs || !path || !path.isAbsolute(parentFolder)) {
    throw new Error('Choose an absolute workspace folder for the new project.');
  }

  await fs.ensureDir(parentFolder);
  const realParent = await fs.realpath(parentFolder);
  const baseName = getNewLocalProjectBaseName(projectName);

  for (let attempt = 1; attempt <= 1000; attempt++) {
    const name = attempt === 1 ? baseName : baseName + ' ' + attempt;
    const folder = path.join(realParent, name);
    try {
      // Non-recursive mkdir atomically reserves a new, empty directory. An
      // existing directory, file, or link is a collision, never a save target.
      await fs.mkdir(folder);
      return path.join(folder, name + '.json');
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
  }
  throw new Error('Could not find an unused name for the new project folder.');
};

export const writeNewLocalProjectMarker = async (
  projectFile: string
): Promise<void> => {
  const projectFileName = path.basename(projectFile);
  const folder = path.dirname(projectFile);
  await fs.writeFile(
    path.join(folder, '.loneforge-project'),
    JSON.stringify({ version: 1, projectFile: projectFileName }) + '\n',
    { encoding: 'utf8', flag: 'wx' }
  );
};
