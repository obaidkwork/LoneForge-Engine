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
  const { showConfirmation } = useAlertDialog();
  const onRemoveProject = async (project: FileMetadataAndStorageProviderName) => {
    const confirmed = await showConfirmation({
      title: t`Remove from Recents?`,
      message: t`This only removes the shortcut. Your game files stay on disk.`,
      confirmButtonLabel: t`Remove`,
    });
    if (confirmed) removeRecentProjectFile(project);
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
                  onRemove={() => onRemoveProject(project)}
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
