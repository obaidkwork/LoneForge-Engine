// @flow
import * as React from 'react';
import { Trans, t } from '@lingui/macro';
import { I18n } from '@lingui/react';
import IconButton from '../../../UI/IconButton';
import Trash from '../../../UI/CustomSvgIcons/Trash';
import Picture from '../../../UI/CustomSvgIcons/Picture';
import ChevronArrowRight from '../../../UI/CustomSvgIcons/ChevronArrowRight';
import { type FileMetadata } from '../../../ProjectsStorage';
import optionalRequire from '../../../Utils/OptionalRequire';
import './LocalProjectCard.css';

const fs = optionalRequire('fs');
const path = optionalRequire('path');
const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024;

type Props = {|
  file: FileMetadata,
  onOpen: () => Promise<void>,
  onDelete: () => Promise<void>,
  deletePending: boolean,
|};

export default function LocalProjectCard({ file, onOpen, onDelete, deletePending }: Props): React.Node {
  const { fileIdentifier, name, lastModifiedDate } = file;
  const displayName = name || (path ? path.basename(fileIdentifier) : fileIdentifier);
  const folder = path ? path.dirname(fileIdentifier) : fileIdentifier;
  const folderParts = folder.split(/[\\/]/).filter(Boolean);
  const location = folderParts.length > 2
    ? '…' + (path ? path.sep : '/') + folderParts.slice(-2).join(path ? path.sep : '/')
    : folder;
  const savedDate = typeof lastModifiedDate === 'number' && Number.isFinite(lastModifiedDate)
    ? new Date(lastModifiedDate)
    : null;
  const dateLabel = savedDate && !Number.isNaN(savedDate.getTime())
    ? new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(savedDate)
    : null;
  const nameId = React.useId();
  const openId = React.useId();
  const [cover, setCover] = React.useState<?string>(null);

  React.useEffect(() => {
    // Read only an optional adjacent, deliberately named local PNG. No game
    // code, project resources, remote URLs, or thumbnails in project saves.
    setCover(null);
    if (!fs || !path || !path.isAbsolute(fileIdentifier)) return;
    const coverPath = fileIdentifier + '.thumbnail.png';
    let alive = true;
    fs.promises.lstat(coverPath).then(async stats => {
      if (!alive || !stats.isFile() || stats.size > MAX_THUMBNAIL_BYTES) return;
      const bytes = await fs.promises.readFile(coverPath);
      if (
        alive &&
        bytes.length <= MAX_THUMBNAIL_BYTES &&
        bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
      ) {
        setCover('data:image/png;base64,' + bytes.toString('base64'));
      }
    }).catch(() => {});
    return () => { alive = false; };
  }, [fileIdentifier]);

  return (
    <li className="loneforge-project-card">
      <button
        className="loneforge-project-open"
        type="button"
        aria-labelledby={openId + ' ' + nameId}
        onClick={onOpen}
      >
        <span className="loneforge-project-cover" aria-hidden="true">
          {cover ? (
            <img src={cover} alt="" onError={() => setCover(null)} />
          ) : (
            <Picture fontSize="small" />
          )}
        </span>
        <span className="loneforge-project-caption">
          <strong id={nameId} className="loneforge-project-name">
            {displayName}
          </strong>
          <span className="loneforge-project-path" title={fileIdentifier}>
            {location}
          </span>
          {dateLabel && <span className="loneforge-project-updated"><Trans>Saved</Trans>{' '}{dateLabel}</span>}
        </span>
        <span id={openId} className="loneforge-project-open-label">
          <Trans>Open</Trans>
          <ChevronArrowRight fontSize="small" aria-hidden="true" />
        </span>
      </button>
      <div className="loneforge-project-remove">
        <I18n>
          {({ i18n }) => {
            const label = t`Delete project`;
            return (
              <IconButton
                aria-label={i18n._(label)}
                aria-describedby={nameId}
                tooltip={label}
                disabled={deletePending}
                onClick={onDelete}
              >
                <Trash fontSize="small" />
              </IconButton>
            );
          }}
        </I18n>
      </div>
    </li>
  );
}
