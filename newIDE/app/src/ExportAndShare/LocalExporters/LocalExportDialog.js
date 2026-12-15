// @flow
import * as React from 'react';
import { I18n } from '@lingui/react';
import { Trans } from '@lingui/macro';
import Dialog from '../../UI/Dialog';
import FlatButton from '../../UI/FlatButton';
import { Tabs } from '../../UI/Tabs';
import AuthenticatedUserContext from '../../Profile/AuthenticatedUserContext';
import EventsFunctionsExtensionsContext from '../../EventsFunctionsExtensionsLoader/EventsFunctionsExtensionsContext';
import type { GameAndBuildsManager } from '../../Utils/UseGameAndBuildsManager';
import ExportLauncher from '../ShareDialog/ExportLauncher';
import type { ShareDialogWithoutExportsProps } from '../ShareDialog';
import { localManualExporters } from '.';

// Manual exporters never register a game or start a hosted build.
const noopAsync = async () => {};
const localBuildsManager: GameAndBuildsManager = {
  game: null,
  setGame: () => {},
  refreshGame: noopAsync,
  gameAvailabilityError: null,
  registerGameIfNeeded: noopAsync,
  gameBuilds: null,
  refreshGameBuilds: noopAsync,
};

export default function LocalExportDialog({
  project,
  onSaveProject,
  isSavingProject,
  onClose,
  onChangeSubscription,
}: ShareDialogWithoutExportsProps): React.Node {
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const [exporting, setExporting] = React.useState(false);
  const authenticatedUser = React.useContext(AuthenticatedUserContext);
  const eventsFunctionsExtensionsState = React.useContext(
    EventsFunctionsExtensionsContext
  );
  const exporter = localManualExporters[selectedIndex];
  if (!project || !exporter) return null;

  return (
    <Dialog
      open
      title={<Trans>Export game</Trans>}
      id="export-dialog"
      maxWidth="sm"
      onRequestClose={exporting ? undefined : onClose}
      actions={[
        <FlatButton
          key="close"
          label={<Trans>Close</Trans>}
          onClick={onClose}
          disabled={exporting}
        />,
      ]}
      flexColumnBody
    >
      <Tabs
        value={selectedIndex}
        onChange={setSelectedIndex}
        options={localManualExporters.map((choice, index) => ({
          value: index,
          disabled: exporting,
          label: choice.tabName,
          id: 'local-export-' + choice.key,
        }))}
      />
      <I18n>
        {({ i18n }) => (
          <ExportLauncher
            key={exporter.key}
            i18n={i18n}
            authenticatedUser={authenticatedUser}
            eventsFunctionsExtensionsState={eventsFunctionsExtensionsState}
            exportPipeline={exporter.exportPipeline}
            project={project}
            onSaveProject={onSaveProject}
            isSavingProject={isSavingProject}
            gameAndBuildsManager={localBuildsManager}
            onChangeSubscription={onChangeSubscription}
            setIsNavigationDisabled={() => {}}
            onExportLaunched={() => setExporting(true)}
            onExportSucceeded={async () => setExporting(false)}
            onExportErrored={() => setExporting(false)}
          />
        )}
      </I18n>
    </Dialog>
  );
}
