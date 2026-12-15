// @flow
import {
  type FileMetadataAndStorageProviderName,
  type StorageProvider,
} from '../ProjectsStorage';
import { localFileStorageProviderInternalName } from '../ProjectsStorage/LocalFileStorageProvider/LocalFileStorageProviderInternalName';

export const findLocalProjectStorageProvider = (
  providers: Array<StorageProvider>
): ?StorageProvider =>
  providers.find(
    provider =>
      provider.internalName === localFileStorageProviderInternalName &&
      !provider.disabled
  );

export const getLocalRecentProjects = (
  projects: Array<FileMetadataAndStorageProviderName>
): Array<FileMetadataAndStorageProviderName> =>
  projects
    .filter(
      project =>
        project.storageProviderName === localFileStorageProviderInternalName
    )
    .sort(
      (left, right) =>
        (right.fileMetadata.lastModifiedDate || 0) -
        (left.fileMetadata.lastModifiedDate || 0)
    );
