// @flow
import * as React from 'react';
import { Trans, t } from '@lingui/macro';
import { I18n } from '@lingui/react';
import Search from '../../../UI/CustomSvgIcons/Search';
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
  const [search, setSearch] = React.useState('');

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
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visibleProjects = words.length
    ? projects.filter(({ fileMetadata }) => {
        const haystack = ((fileMetadata.name || '') + ' ' + fileMetadata.fileIdentifier)
          .toLowerCase().replace(/\\/g, '/');
        return words.every(word => haystack.includes(word.replace(/\\/g, '/')));
      })
    : projects;

  return (
    <SectionContainer flexBody>
      <SectionRow>
        <div className="loneforge-projects">
          <header className="loneforge-projects-header">
            <div className="loneforge-projects-heading">
              <Text size="section-title" noMargin><Trans>Projects</Trans></Text>
              <Text color="secondary" size="body2" noMargin><Trans>Start something new or pick up where you left off.</Trans></Text>
            </div>
            <div className="loneforge-projects-actions">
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
            </div>
          </header>
          <section aria-labelledby="loneforge-recent-projects-title">
            <div className="loneforge-recents-header">
              <h2 id="loneforge-recent-projects-title" style={{ margin: 0, fontSize: 16 }}>
                <Trans>Recent projects</Trans>
              </h2>
              {!!projects.length && (
                <I18n>
                  {({ i18n }) => (
                    <label className="loneforge-recents-search">
                      <Search fontSize="small" aria-hidden="true" />
                      <input
                        id="loneforge-search-recent-projects"
                        type="search"
                        aria-label={i18n._(t`Search recent projects`)}
                        placeholder={i18n._(t`Search recent projects`)}
                        value={search}
                        onChange={event => setSearch(event.currentTarget.value)}
                      />
                    </label>
                  )}
                </I18n>
              )}
            </div>
            {visibleProjects.length > 0 && (
              <ul className="loneforge-project-cards">
                {visibleProjects.map(project => (
                  <LocalProjectCard
                    key={project.fileMetadata.fileIdentifier}
                    file={project.fileMetadata}
                    onOpen={() => onOpenProject(project)}
                    onDelete={() => onDeleteProject(project)}
                    deletePending={deletePending}
                  />
                ))}
              </ul>
            )}
            {!visibleProjects.length && (
              <div className="loneforge-recents-empty" role="status">
                <Text size="sub-title" noMargin>
                  {projects.length ? <Trans>No matching projects</Trans> : <Trans>No recent projects yet</Trans>}
                </Text>
                <Text size="body2" color="secondary" noMargin>
                  {projects.length
                    ? <Trans>Try another name or part of a folder path.</Trans>
                    : <Trans>Create a project or open one from this computer. It will appear here next time.</Trans>}
                </Text>
                {!!projects.length && (
                  <FlatButton label={<Trans>Clear search</Trans>} onClick={() => setSearch('')} />
                )}
              </div>
            )}
          </section>
        </div>
      </SectionRow>
    </SectionContainer>
  );
}
