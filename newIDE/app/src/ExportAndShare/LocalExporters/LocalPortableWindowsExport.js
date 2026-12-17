// @flow
import * as React from 'react';
import { Trans } from '@lingui/macro';
import assignIn from 'lodash/assignIn';
import RaisedButton from '../../UI/RaisedButton';
import Text from '../../UI/Text';
import { Column, Line } from '../../UI/Grid';
import LocalFolderPicker from '../../UI/LocalFolderPicker';
import optionalRequire from '../../Utils/OptionalRequire';
import { isURL } from '../../ResourcesList/ResourceUtils';
import { findGDJS } from '../../GameEngineFinder/LocalGDJSFinder';
import LocalFileSystem from './LocalFileSystem';
import { type ExportPipeline } from '../ExportPipeline.flow';

const electron = optionalRequire('electron');
const remote = optionalRequire('@electron/remote');
const process = optionalRequire('process');
const path = optionalRequire('path');
const gd: libGDevelop = global.gd;
const linkedAssetsError = 'Download or replace linked online assets before exporting a portable Windows game.';

export const supportsPortableWindows = !!(
  electron && electron.ipcRenderer && process &&
  process.platform === 'win32' && process.arch === 'x64'
);

type ExportState = {| outputDir: string |};
type StagedExport = {| id: string, name: string, width: number, height: number |};

export const localPortableWindowsExportPipeline: ExportPipeline<
  ExportState, string, StagedExport, StagedExport, string
> = {
  name: 'local-portable-windows',
  getInitialExportState: project => ({ outputDir: project.getLastCompilationDirectory() }),
  canLaunchBuild: ({ outputDir }) => !!outputDir,
  isNavigationDisabled: () => false,

  renderHeader: ({ exportState, updateExportState, project, exportStep }) =>
    exportStep !== 'done' ? (
      <Column noMargin expand>
        <Text>
          <Trans>
            Create a ZIP with Play.exe for Windows x64. Extract it and play offline
            without installing LoneForge or Node.js. Use local assets. For native
            extensions that need Node.js, use Desktop (manual).
          </Trans>
        </Text>
        <LocalFolderPicker
          type="export"
          value={exportState.outputDir}
          defaultPath={project.getLastCompilationDirectory()}
          onChange={outputDir => updateExportState(() => ({ outputDir }))}
          fullWidth
        />
      </Column>
    ) : null,

  renderExportFlow: ({ disabled, isExporting, exportStep, launchExport }) =>
    exportStep !== 'done' ? (
      <Line justifyContent="center">
        <RaisedButton
          id="launch-export-local-portable-windows-button"
          label={isExporting ? <Trans>Exporting...</Trans> : <Trans>Export Windows ZIP</Trans>}
          disabled={disabled || isExporting}
          onClick={launchExport}
          primary
        />
      </Line>
    ) : null,

  prepareExporter: async () => {
    const { gdjsRoot } = await findGDJS();
    return gdjsRoot;
  },

  launchExport: async ({ project, exportState }, gdjsRoot, fallbackAuthor) => {
    const { ipcRenderer } = electron;
    const resources = project.getResourcesManager();
    if (resources.getAllResourceNames().toJSArray().some(name =>
      isURL(resources.getResource(name).getFile())
    )) throw new Error(linkedAssetsError);
    const { id, folder } = await ipcRenderer.invoke('loneforge-portable-prepare', exportState.outputDir);
    const fileSystem = new gd.AbstractFileSystemJS();
    let exporter;
    let options;
    try {
      const localFileSystem = new LocalFileSystem({ downloadUrlsToLocalFiles: true });
      exporter = new gd.Exporter(assignIn(fileSystem, localFileSystem), gdjsRoot);
      options = new gd.ExportOptions(project, folder);
      if (fallbackAuthor) options.setFallbackAuthor(fallbackAuthor.id, fallbackAuthor.username);
      if (!exporter.exportWholePixiProject(options)) throw new Error('Could not export the game files for Windows.');
      if (localFileSystem.getAllUrlFilesIn(folder).length) throw new Error(linkedAssetsError);
      return { id, name: project.getName(), width: project.getGameResolutionWidth(), height: project.getGameResolutionHeight() };
    } catch (error) {
      await ipcRenderer.invoke('loneforge-portable-discard', id);
      throw error;
    } finally {
      if (options) options.delete();
      if (exporter) exporter.delete();
      fileSystem.delete();
    }
  },

  launchResourcesDownload: async (_context, output) => output,
  launchCompression: async (_context, { id, name, width, height }) =>
    electron.ipcRenderer.invoke('loneforge-portable-finish', id, { name, width, height }),

  renderDoneFooter: ({ compressionOutput }) => (
    <Column noMargin>
      <Text>{path.basename(compressionOutput)}</Text>
      <Text><Trans>Extract the ZIP and open Play.exe. The build is unsigned.</Trans></Text>
      <Line justifyContent="center">
        <RaisedButton primary label={<Trans>Show ZIP in File Explorer</Trans>}
          onClick={() => remote.shell.showItemInFolder(compressionOutput)} />
      </Line>
    </Column>
  ),
};
