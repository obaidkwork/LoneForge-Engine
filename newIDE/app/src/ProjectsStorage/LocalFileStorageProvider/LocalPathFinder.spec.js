import {
  findDefaultFolder,
  findEmptyPathInWorkspaceFolder,
} from './LocalPathFinder';
import path from 'path';

jest.mock('../../Utils/OptionalRequire', () => name =>
  name === 'path'
    ? require('path')
    : {
        accessSync: () => {
          throw new Error('Not found');
        },
      }
);

const home = path.resolve('qa-home');
const documents = path.join(home, 'OneDrive', 'Documents');
const app = { getPath: type => (type === 'home' ? home : documents) };

test('uses an engine-specific folder outside the synchronized Documents folder', () => {
  expect(findDefaultFolder(app)).toBe(path.join(home, 'LoneForge Projects'));
  expect(
    findEmptyPathInWorkspaceFolder(
      app,
      path.join(documents, 'GDevelop projects')
    )
  ).toBe(path.join(home, 'LoneForge Projects', 'My project'));
});

test('keeps an explicitly chosen custom folder unchanged', () => {
  const custom = path.join(home, 'My game workspace');
  expect(findEmptyPathInWorkspaceFolder(app, custom)).toBe(
    path.join(custom, 'My project')
  );
});
