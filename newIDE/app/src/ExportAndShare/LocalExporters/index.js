// @flow
import { type Exporter } from '../ShareDialog';
import { Trans } from '@lingui/macro';
import * as React from 'react';
import { supportsPortableWindows, localPortableWindowsExportPipeline } from './LocalPortableWindowsExport';
import { supportsSingleHtml, localSingleHtmlExportPipeline } from './LocalSingleHtmlExport';
import { localCordovaExportPipeline } from './LocalCordovaExport';
import { localElectronExportPipeline } from './LocalElectronExport';
import { localHTML5ExportPipeline } from './LocalHTML5Export';
import { cordovaExporter } from '../GenericExporters/CordovaExport';
import { html5Exporter } from '../GenericExporters/HTML5Export';
import { electronExporter } from '../GenericExporters/ElectronExport';

const portableExporters: Array<Exporter> = supportsPortableWindows ? [{
  key: 'portablewindowsexport',
  name: <Trans>Portable Windows (x64)</Trans>,
  tabName: <Trans>Portable Windows</Trans>,
  helpPage: '',
  exportPipeline: localPortableWindowsExportPipeline,
}] : [];

const singleHtmlExporters: Array<Exporter> = supportsSingleHtml ? [{
  key: 'singlehtmlexport',
  name: <Trans>Single HTML File</Trans>,
  tabName: <Trans>Single HTML File</Trans>,
  helpPage: '',
  exportPipeline: localSingleHtmlExportPipeline,
}] : [];

export const localManualExporters: Array<Exporter> = [
  // $FlowFixMe[incompatible-type]
  {
    ...html5Exporter,
    exportPipeline: localHTML5ExportPipeline,
  },
  ...singleHtmlExporters,
  // $FlowFixMe[incompatible-type]
  {
    ...cordovaExporter,
    exportPipeline: localCordovaExportPipeline,
  },
  // $FlowFixMe[incompatible-type]
  {
    ...electronExporter,
    exportPipeline: localElectronExportPipeline,
  },
  ...portableExporters,
];
