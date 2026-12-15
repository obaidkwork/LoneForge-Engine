import fs from 'fs-extra';
import os from 'os';
import path from 'path';
import {
  getNewLocalProjectBaseName,
  reserveNewLocalProjectFile,
  writeNewLocalProjectMarker,
} from './NewLocalProjectDirectory';

jest.mock('../../Utils/OptionalRequire', () => name => jest.requireActual(name));

describe('dedicated local project folders', () => {
  it('maps unsafe Windows names to a safe, nonempty basename', () => {
    expect(getNewLocalProjectBaseName('  Game : Forge?  ')).toBe('Game Forge');
    expect(getNewLocalProjectBaseName('..')).toBe('New project');
    expect(getNewLocalProjectBaseName('con.TXT')).toBe('_con.TXT');
    expect(getNewLocalProjectBaseName('LPT¹')).toBe('_LPT¹');
    expect(getNewLocalProjectBaseName('hello.   ')).toBe('hello');
    expect(getNewLocalProjectBaseName('A'.repeat(79) + '💡')).toBe('A'.repeat(79));
  });

  it('reserves sibling folders without reusing existing files or directories', async () => {
    const workspace = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'loneforge-project-test-')));
    const reserved = [];
    const existingFolder = path.join(workspace, 'My game 2');
    const existingFile = path.join(workspace, 'My game');
    try {
      await fs.writeFile(existingFile, 'leave unchanged');
      await fs.mkdir(existingFolder);
      const a = await reserveNewLocalProjectFile(workspace, 'My game');
      reserved.push(a);
      const b = await reserveNewLocalProjectFile(workspace, 'My game');
      reserved.push(b);
      expect(a).toBe(path.join(workspace, 'My game 3', 'My game 3.json'));
      expect(b).toBe(path.join(workspace, 'My game 4', 'My game 4.json'));
      expect(await fs.readFile(existingFile, 'utf8')).toBe('leave unchanged');
      expect(await fs.readdir(existingFolder)).toEqual([]);
      const marker = path.join(path.dirname(a), '.loneforge-project');
      expect(await fs.pathExists(marker)).toBe(false);
      await fs.writeFile(a, '{}');
      await writeNewLocalProjectMarker(a);
      expect(await fs.readJson(marker)).toEqual({
        version: 1,
        projectFile: 'My game 3.json',
      });
      await expect(writeNewLocalProjectMarker(a)).rejects.toMatchObject({
        code: 'EEXIST',
      });
    } finally {
      for (const file of reserved) {
        const child = path.dirname(file);
        if (path.dirname(child) !== workspace) {
          throw new Error('Refusing to clean outside the scratch workspace');
        }
        for (const name of [path.basename(file), '.loneforge-project']) {
          const item = path.join(child, name);
          if (await fs.pathExists(item)) await fs.unlink(item);
        }
        await fs.rmdir(child);
      }
      if (await fs.pathExists(existingFile)) await fs.unlink(existingFile);
      if (await fs.pathExists(existingFolder)) await fs.rmdir(existingFolder);
      await fs.rmdir(workspace);
    }
  });

  it('rejects a relative destination before touching the filesystem', async () => {
    await expect(
      reserveNewLocalProjectFile('relative-folder', 'My game')
    ).rejects.toThrow('absolute workspace');
  });
});
