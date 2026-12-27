// @flow
import * as React from 'react';
import { Trans } from '@lingui/macro';
import ReactMarkdown from 'react-markdown';
import Dialog from '../UI/Dialog';
import FlatButton from '../UI/FlatButton';
import RaisedButton from '../UI/RaisedButton';
import Text from '../UI/Text';
import { ColumnStackLayout } from '../UI/Layout';
import Window from '../Utils/Window';
import optionalRequire from '../Utils/OptionalRequire';
import { getLoneForgeVersion } from '../Version';
import {
  getElectronUpdateStatusLabel,
  type ElectronUpdateStatus,
} from './UpdaterTools';

const electron = optionalRequire('electron');
const ipc = electron ? electron.ipcRenderer : null;
const OPEN_UPDATES_EVENT = 'loneforge-open-updates';
export const openLoneForgeUpdates = (check: boolean = true) => {
  if (!ipc) {
    Window.openExternalURL(
      'https://github.com/obaidkwork/LoneForge-Engine/releases'
    );
    return;
  }
  window.dispatchEvent(
    new CustomEvent(OPEN_UPDATES_EVENT, { detail: { check } })
  );
};

const LoneForgeUpdateDialog = ({
  updateStatus,
}: {|
  updateStatus: ElectronUpdateStatus,
|}): React.Node => {
  const [open, setOpen] = React.useState(false);
  const [fallback, setFallback] = React.useState<ElectronUpdateStatus>({
    status: 'unknown',
    message: '',
  });
  const [installing, setInstalling] = React.useState(false);
  const [installError, setInstallError] = React.useState('');
  const check = React.useCallback(() => {
    if (ipc) ipc.send('updates-check-and-download', { explicit: true });
  }, []);
  React.useEffect(
    () => {
      if (!ipc) return;
      const onOpen = (event: any) => {
        setOpen(true);
        setInstallError('');
        ipc
          .invoke('loneforge-update-state')
          .then(state => {
            if (state) setFallback(state);
          })
          .catch(() => {});
        if (event.detail && event.detail.check) check();
      };
      window.addEventListener(OPEN_UPDATES_EVENT, onOpen);
      return () => window.removeEventListener(OPEN_UPDATES_EVENT, onOpen);
    },
    [check]
  );
  if (!open) return null;
  const status = updateStatus.status === 'unknown' ? fallback : updateStatus;
  const isBusy = [
    'checking-for-update',
    'update-available',
    'download-progress',
  ].includes(status.status);
  const ready = status.status === 'update-downloaded';
  const install = async () => {
    if (!ipc || !ready || installing) return;
    setInstalling(true);
    setInstallError('');
    try {
      const result = await ipc.invoke('loneforge-install-update');
      if (!result || !result.ok)
        setInstallError(
          result && result.error
            ? result.error
            : 'Unable to open the verified installer.'
        );
    } catch (error) {
      setInstallError(error.message || 'Unable to open the installer.');
    } finally {
      setInstalling(false);
    }
  };
  const info = status.info;
  return (
    <Dialog
      id="loneforge-update-dialog"
      title={<Trans>LoneForge Engine Updates</Trans>}
      open
      maxWidth="sm"
      onRequestClose={() => setOpen(false)}
      actions={[
        <FlatButton
          key="close"
          label={<Trans>Close</Trans>}
          onClick={() => setOpen(false)}
        />,
        <FlatButton
          key="check"
          id="loneforge-update-check-again"
            primary
          label={<Trans>Check for Updates</Trans>}
          disabled={isBusy || installing}
          onClick={check}
        />,
        ...(ready
          ? [
              <RaisedButton
                key="install"
                id="loneforge-install-update-button"
                label={<Trans>Install Update</Trans>}
                primary
                disabled={installing}
                onClick={install}
              />,
            ]
          : []),
      ]}
    >
      <ColumnStackLayout noMargin>
        <Text>
          <Trans>Installed version:</Trans>{' '}
          {status.installedVersion || getLoneForgeVersion()}
        </Text>
        {info && info.version && (
          <Text size="sub-title">
            <Trans>Available version:</Trans> {info.version}
          </Text>
        )}
        <Text>
          {status.status === 'error'
            ? status.message
            : getElectronUpdateStatusLabel(status.status) || status.message}
        </Text>
        {status.status === 'download-progress' && (
          <React.Fragment>
            <progress
              aria-label="Update download progress"
              max={100}
              value={status.percent || 0}
              style={{ width: '100%', accentColor: '#FBA02A' }}
            />
            <Text size="body-small">{status.percent || 0}%</Text>
          </React.Fragment>
        )}
        {ready && (
          <Text>
            <Trans>
              Save your projects before installing. LoneForge will open the
              verified installer and close normally. Closing this dialog or
              quitting LoneForge will not install an update.
            </Trans>
          </Text>
        )}
        {installError && <Text color="error">{installError}</Text>}
        {info && info.version && (
          <ColumnStackLayout noMargin>
            <Text size="sub-title">
              <Trans>LoneForge release notes</Trans>
            </Text>
            <ReactMarkdown
              skipHtml
              allowedElements={[
                'p',
                'h1',
                'h2',
                'h3',
                'h4',
                'ul',
                'ol',
                'li',
                'strong',
                'em',
                'code',
                'pre',
                'blockquote',
                'hr',
                'br',
              ]}
              unwrapDisallowed
            >
              {info.releaseNotes || 'Release notes are not available yet.'}
            </ReactMarkdown>
            <FlatButton
              label={<Trans>View LoneForge release on GitHub</Trans>}
              onClick={() =>
                Window.openExternalURL(
                  'https://github.com/obaidkwork/LoneForge-Engine/releases'
                )
              }
            />
          </ColumnStackLayout>
        )}
      </ColumnStackLayout>
    </Dialog>
  );
};
export default LoneForgeUpdateDialog;
