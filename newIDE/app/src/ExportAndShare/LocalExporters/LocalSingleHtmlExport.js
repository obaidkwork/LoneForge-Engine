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
const linkedAssetsError = 'Download or replace linked online assets, or use the standard HTML5 export.';

export const supportsSingleHtml = !!(electron && electron.ipcRenderer && process && process.platform === 'win32');

type ExportState = {| outputDir: string |};
type StagedExport = {| id: string |};

export const localSingleHtmlExportPipeline: ExportPipeline<
  ExportState, string, StagedExport, StagedExport, string
> = {
  name: 'local-single-html',
  getInitialExportState: project => ({ outputDir: project.getLastCompilationDirectory() }),
  canLaunchBuild: ({ outputDir }) => !!outputDir,
  isNavigationDisabled: () => false,

  renderHeader: ({ exportState, updateExportState, project, exportStep }) =>
    exportStep !== 'done' ? (
      <Column noMargin expand>
        <Text>
          <Trans>
            Create a single Play.html file a player can open offline in a desktop browser.
            Use local images and audio. For projects that need separate files, use HTML5.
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
          id="launch-export-local-single-html-button"
          label={isExporting ? <Trans>Exporting...</Trans> : <Trans>Export HTML File</Trans>}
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
    const { id, folder } = await ipcRenderer.invoke('loneforge-single-html-prepare', exportState.outputDir);
    const fileSystem = new gd.AbstractFileSystemJS();
    let exporter;
    let options;
    try {
      const localFileSystem = new LocalFileSystem({ downloadUrlsToLocalFiles: true });
      exporter = new gd.Exporter(assignIn(fileSystem, localFileSystem), gdjsRoot);
      options = new gd.ExportOptions(project, folder);
      if (fallbackAuthor) options.setFallbackAuthor(fallbackAuthor.id, fallbackAuthor.username);
      if (!exporter.exportWholePixiProject(options)) throw new Error('Could not prepare the game. Try the standard HTML5 export.');
      if (localFileSystem.getAllUrlFilesIn(folder).length) throw new Error(linkedAssetsError);
      return { id };
    } catch (error) {
      await ipcRenderer.invoke('loneforge-single-html-discard', id);
      throw error;
    } finally {
      if (options) options.delete();
      if (exporter) exporter.delete();
      fileSystem.delete();
    }
  },

  launchResourcesDownload: async (_context, output) => output,
  launchCompression: async (_context, { id }) =>
    electron.ipcRenderer.invoke('loneforge-single-html-finish', id),

  renderDoneFooter: ({ compressionOutput }) => (
    <Column noMargin>
      <Text>{path.basename(compressionOutput)}</Text>
      <Text><Trans>Open this HTML file in your browser. No extraction or local server needed.</Trans></Text>
      <Line justifyContent="center">
        <RaisedButton primary label={<Trans>Show HTML File in File Explorer</Trans>}
          onClick={() => remote.shell.showItemInFolder(compressionOutput)} />
      </Line>
    </Column>
  ),
};
