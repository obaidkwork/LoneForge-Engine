import {
  findLocalProjectStorageProvider,
  getLocalRecentProjects,
} from './LocalProjectDefaults';

describe('LoneForge local project defaults', () => {
  const cloud = { internalName: 'Cloud' };
  const local = { internalName: 'LocalFile' };

  test('prefers the native local provider even when cloud is listed first', () => {
    expect(findLocalProjectStorageProvider([cloud, local])).toBe(local);
  });

  test('returns no provider rather than falling back to cloud', () => {
    expect(
      findLocalProjectStorageProvider([cloud, { ...local, disabled: true }])
    ).toBeUndefined();
  });

  test('shows local recent projects in date order without mutating preferences', () => {
    const files = [
      {
        storageProviderName: 'LocalFile',
        fileMetadata: { fileIdentifier: 'earlier.json', lastModifiedDate: 1 },
      },
      {
        storageProviderName: 'Cloud',
        fileMetadata: { fileIdentifier: 'remote' },
      },
      {
        storageProviderName: 'LocalFile',
        fileMetadata: { fileIdentifier: 'later.json', lastModifiedDate: 2 },
      },
    ];
    expect(
      getLocalRecentProjects(files).map(
        file => file.fileMetadata.fileIdentifier
      )
    ).toEqual(['later.json', 'earlier.json']);
    expect(files[0].fileMetadata.fileIdentifier).toBe('earlier.json');
  });
});
