// @flow

// Keep upstream metadata loaded so existing projects can be opened and
// repaired without dropping unsupported events or behaviors.
export const isMultiplayerExtension = (name: string): boolean =>
  name === 'Multiplayer' || name === 'P2P';

export const getUsedMultiplayerExtensions = (project: gdProject): string[] => {
  const gd: libGDevelop = global.gd;
  // Copy the values immediately: the Emscripten [Value] bindings use
  // borrowed temporary storage for both the scan and its vector.
  return gd.UsedExtensionsFinder.scanProject(project)
    .getUsedExtensions()
    .toNewVectorString()
    .toJSArray()
    .filter(isMultiplayerExtension);
};

export const assertSinglePlayerProject = (project: gdProject): void => {
  const extensions = getUsedMultiplayerExtensions(project);
  if (extensions.length) {
    throw new Error(
      'This project uses unsupported multiplayer features (' +
        extensions.join(', ') +
        '). Remove those events and behaviors before running or exporting it in LoneForge.'
    );
  }
};
