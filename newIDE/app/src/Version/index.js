// @flow
import { isMultiplayerExtension } from '../Utils/SinglePlayerProject';
import VersionMetadata from './VersionMetadata';
import semverGreaterThan from 'semver/functions/gt';

export const getLoneForgeVersion = (): string => VersionMetadata.loneforgeVersion || "0.1.0-preview.9";
export const getIDEVersion = (): string => VersionMetadata.version;
export const getIDEVersionWithHash = (): string =>
  VersionMetadata.versionWithHash;

let gdCoreVersionString = '';
export const getGDCoreVersion = (): string => {
  if (gdCoreVersionString) return gdCoreVersionString;

  const gd: libGDevelop = global.gd;
  gdCoreVersionString = gd ? gd.VersionWrapper.fullString() : 'Unknown';
  return gdCoreVersionString;
};

export const shouldHideExtension = (
  project: gdProject,
  extension: gdPlatformExtension
): boolean => {
  if (isMultiplayerExtension(extension.getName())) return true;
  const initialGDVersion = project.getInitialGDVersion();
  return (
    !!initialGDVersion &&
    extension.isDeprecated() &&
    !semverGreaterThan(extension.getDeprecationGDVersion(), initialGDVersion)
  );
};
