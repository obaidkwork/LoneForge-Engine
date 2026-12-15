// @flow
import {
  assertSinglePlayerProject,
  getUsedMultiplayerExtensions,
  isMultiplayerExtension,
} from './SinglePlayerProject';

const gd: libGDevelop = global.gd;

describe('LoneForge single-player policy', () => {
  it.each(['Multiplayer', 'P2P'])(
    'recognizes the upstream multiplayer extension %s',
    name => expect(isMultiplayerExtension(name)).toBe(true)
  );

  it.each(['BuiltinObject', 'PlatformBehavior', 'Network', 'CommunityExtension'])(
    'does not exclude the unrelated extension %s',
    name => expect(isMultiplayerExtension(name)).toBe(false)
  );

  it('allows a fresh single-player project through the actual project scanner', () => {
    const project = gd.ProjectHelper.createNewGDJSProject();
    try {
      expect(getUsedMultiplayerExtensions(project)).toEqual([]);
      expect(() => assertSinglePlayerProject(project)).not.toThrow();
    } finally {
      project.delete();
    }
  });
});
