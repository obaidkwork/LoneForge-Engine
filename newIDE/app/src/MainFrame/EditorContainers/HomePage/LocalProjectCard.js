// @flow
import * as React from 'react';
import { t } from '@lingui/macro';
import { I18n } from '@lingui/react';
import IconButton from '../../../UI/IconButton';
import Trash from '../../../UI/CustomSvgIcons/Trash';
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
  const { fileIdentifier, name } = file;
  const displayName = name || (path ? path.basename(fileIdentifier) : fileIdentifier);
  const nameId = React.useId();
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
      <button className="loneforge-project-open" type="button" onClick={onOpen}>
        <span className="loneforge-project-cover" aria-hidden="true">
          {cover ? (
            <img src={cover} alt="" onError={() => setCover(null)} />
          ) : (
            <svg viewBox="0 0 32 32" width="32" height="32" fill="currentColor">
              <path d="M4 6h24v20H4zM7 9v14h18V9z" fillRule="evenodd" />
              <path d="M8 22l5-7 4 4 3-3 4 6zM17 11h4v4h-4z" />
            </svg>
          )}
        </span>
        <span className="loneforge-project-caption">
          <strong id={nameId} className="loneforge-project-name">
            {displayName}
          </strong>
          <span className="loneforge-project-path" title={fileIdentifier}>
            {fileIdentifier}
          </span>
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
