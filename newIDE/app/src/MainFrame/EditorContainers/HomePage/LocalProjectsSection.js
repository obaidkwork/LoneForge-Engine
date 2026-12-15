// @flow
import * as React from 'react';
import { Trans, t } from '@lingui/macro';
import {
  ColumnStackLayout,
  ResponsiveLineStackLayout,
} from '../../../UI/Layout';
import Text from '../../../UI/Text';
import RaisedButton from '../../../UI/RaisedButton';
import FlatButton from '../../../UI/FlatButton';
import Add from '../../../UI/CustomSvgIcons/Add';
import Folder from '../../../UI/CustomSvgIcons/Folder';
import PreferencesContext from '../../Preferences/PreferencesContext';
import { type FileMetadataAndStorageProviderName } from '../../../ProjectsStorage';
import { getLocalRecentProjects } from '../../../ProjectCreation/LocalProjectDefaults';
import SectionContainer, { SectionRow } from './SectionContainer';
import LocalProjectCard from './LocalProjectCard';
import useAlertDialog from '../../../UI/Alert/useAlertDialog';
import optionalRequire from '../../../Utils/OptionalRequire';

const electron = optionalRequire('electron');

type Props = {|
  canOpen: boolean,
  onChooseProject: () => void,
  onOpenNewProjectSetupDialog: () => void,
  onOpenProject: (file: FileMetadataAndStorageProviderName) => Promise<void>,
|};

export default function LocalProjectsSection({
  canOpen,
  onChooseProject,
  onOpenNewProjectSetupDialog,
  onOpenProject,
}: Props): React.Node {
  const { getRecentProjectFiles, removeRecentProjectFile } = React.useContext(
    PreferencesContext
  );
  const { showAlert, showDeleteConfirmation } = useAlertDialog();
  const isDeleting = React.useRef(false);
  const [deletePending, setDeletePending] = React.useState(false);

  const explainDeleteBlock = (reason: string) => {
    const message =
      reason === 'open'
        ? t`Close the project in all editor windows before deleting it.`
        : reason === 'synced'
        ? t`This project is in a synced location. LoneForge will not permanently delete it from here.`
        : reason === 'changed'
        ? t`The project folder or its files changed while the confirmation was open. Check the folder and try again.`
        : reason === 'delete-failed'
        ? t`Windows could not finish deleting the folder. Some files may already be gone. Check the folder before retrying.`
        : t`LoneForge could not verify a dedicated project folder. Shared or older folders are not deleted from Recents.`;
    return showAlert({ title: t`Could not delete project`, message });
  };

  const onDeleteProject = async (project: FileMetadataAndStorageProviderName) => {
    if (isDeleting.current) return;
    if (!electron || !electron.ipcRenderer) return explainDeleteBlock('unmanaged');
    isDeleting.current = true;
    setDeletePending(true);
    try {
      const filePath = project.fileMetadata.fileIdentifier;
      const plan = await electron.ipcRenderer.invoke(
        'loneforge-project-deletion-check', filePath
      );
      if (!plan.ok) return await explainDeleteBlock(plan.reason);
      const confirmed = await showDeleteConfirmation({
        title: t`Permanently delete project?`,
        header: (
          <div style={{ overflowWrap: 'anywhere', userSelect: 'text' }}>
            <Text size="body" noMargin>{project.fileMetadata.name || filePath}</Text>
            <Text size="body-small" noMargin color="secondary">{plan.folder}</Text>
          </div>
        ),
        message: t`This permanently deletes this folder and all files inside it. This cannot be undone.`,
        fieldMessage: t`Type delete to confirm`,
        confirmText: 'delete',
        confirmButtonLabel: t`Delete`,
      });
      if (!confirmed) return;
      const result = await electron.ipcRenderer.invoke(
        'loneforge-project-delete', filePath, 'delete', plan.identity
      );
      if (!result.ok) return await explainDeleteBlock(result.reason);
      removeRecentProjectFile(project);
    } catch (error) {
      console.error(error);
      await explainDeleteBlock('delete-failed');
    } finally {
      setDeletePending(false);
      isDeleting.current = false;
    }
  };
  const projects = getLocalRecentProjects(getRecentProjectFiles(null));
  return (
    <SectionContainer flexBody>
      <SectionRow>
        <ColumnStackLayout noMargin>
          <ResponsiveLineStackLayout noMargin justifyContent="space-between">
            <Text size="section-title" noMargin>
              <Trans>Projects</Trans>
            </Text>
            <ResponsiveLineStackLayout noMargin>
              <RaisedButton
                primary
                id="home-create-project-button"
                label={<Trans>New project</Trans>}
                icon={<Add fontSize="small" />}
                onClick={onOpenNewProjectSetupDialog}
              />
              {canOpen && (
                <FlatButton
                  id="home-open-local-project-button"
                  label={<Trans>Open project</Trans>}
                  leftIcon={<Folder fontSize="small" />}
                  onClick={onChooseProject}
                />
              )}
            </ResponsiveLineStackLayout>
          </ResponsiveLineStackLayout>
          {projects.length ? (
            <ul className="loneforge-project-cards">
              {projects.map(project => (
                <LocalProjectCard
                  key={project.fileMetadata.fileIdentifier}
                  file={project.fileMetadata}
                  onOpen={() => onOpenProject(project)}
                  onDelete={() => onDeleteProject(project)}
                  deletePending={deletePending}
                />
              ))}
            </ul>
          ) : (
            <Text color="secondary" noMargin>
              <Trans>No recent projects yet.</Trans>
            </Text>
          )}
        </ColumnStackLayout>
      </SectionRow>
    </SectionContainer>
  );
}
