// @flow
import * as React from 'react';
import { Trans } from '@lingui/macro';
import ReactMarkdown from 'react-markdown';
import { Column } from '../../UI/Grid';
import Text from '../../UI/Text';
import PlaceholderLoader from '../../UI/PlaceholderLoader';
import FlatButton from '../../UI/FlatButton';
import Window from '../../Utils/Window';
import { getIDEVersion, getLoneForgeVersion } from '../../Version';
import { getIntegratedEngineNotes } from './IntegratedEngineNotes';

const RELEASE_URL = 'https://github.com/obaidkwork/LoneForge-Engine/releases';
const API_URL =
  'https://api.github.com/repos/obaidkwork/LoneForge-Engine/releases?per_page=100';

type Release = {| name: string, notes: string |};
type Props = {| onUpdated?: () => void, currentOnly?: boolean |};

export const loadLoneForgeReleaseNotes = async (
  fetchImpl: typeof fetch = fetch
): Promise<Array<Release>> => {
  const response = await fetchImpl(API_URL, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!response.ok) throw new Error('Unable to load LoneForge release notes.');
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error('Invalid release notes.');
  return data
    .filter(
      item =>
        item &&
        !item.draft &&
        typeof item.tag_name === 'string' &&
        /^v[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?$/.test(item.tag_name)
    )
    .map(item => ({
      name: item.tag_name.slice(1),
      notes: typeof item.body === 'string' ? item.body.slice(0, 100000) : '',
    }));
};

const Changelog = ({ onUpdated, currentOnly }: Props): React.Node => {
  const [releases, setReleases] = React.useState<?Array<Release>>(null);
  const [failed, setFailed] = React.useState(false);
  React.useEffect(
    () => {
      let active = true;
      loadLoneForgeReleaseNotes()
        .then(items => {
          if (!active) return;
          setReleases(items);
          setFailed(false);
          if (onUpdated) onUpdated();
        })
        .catch(() => {
          if (!active) return;
          setFailed(true);
          if (onUpdated) onUpdated();
        });
      return () => {
        active = false;
      };
    },
    [onUpdated]
  );
  const current = getLoneForgeVersion();
  const items = releases
    ? currentOnly
      ? releases.filter(r => r.name === current)
      : releases
    : [];
  const engineNotes = getIntegratedEngineNotes(getIDEVersion());

  return (
    <Column noMargin>
      {failed && (
        <Text>
          <Trans>
            Unable to load LoneForge release notes. Check your internet
            connection or try again later.
          </Trans>
        </Text>
      )}
      {!failed && !releases && <PlaceholderLoader />}
      {!!releases && !items.length && (
        <Text>
          <Trans>
            No release notes have been published for this LoneForge version yet.
          </Trans>
        </Text>
      )}
      {items.map(r => (
        <React.Fragment key={r.name}>
          <Text size="sub-title">LoneForge {r.name}</Text>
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
            {r.notes || 'Release notes are not available yet.'}
          </ReactMarkdown>
        </React.Fragment>
      ))}
      {engineNotes && (
        <section aria-label="Integrated engine improvements">
          <Text size="sub-title">
            <Trans>LoneForge engine improvements</Trans>
          </Text>
          <Text>
            <Trans>
              These engine features and fixes were included in LoneForge starting
              with version {engineNotes.firstLoneForgeVersion}. They are adapted
              from the upstream GDevelop {engineNotes.upstreamVersion} release
              notes and are available here even when offline.
            </Trans>
          </Text>
          {engineNotes.sections.map(section => (
            <React.Fragment key={section.title}>
              <Text size="sub-title">{section.title}</Text>
              <ul>
                {section.bullets.map(bullet => (
                  <Text key={bullet} displayAsListItem>
                    {bullet}
                  </Text>
                ))}
              </ul>
            </React.Fragment>
          ))}
          <FlatButton
            label={<Trans>View original upstream release notes</Trans>}
            onClick={() => Window.openExternalURL(engineNotes.source)}
          />
        </section>
      )}
      <FlatButton
        label={<Trans>See all LoneForge release notes</Trans>}
        onClick={() => Window.openExternalURL(RELEASE_URL)}
      />
    </Column>
  );
};
export default Changelog;
