// @flow
import * as React from 'react';
import { Trans } from '@lingui/macro';
import { makeStyles } from '@material-ui/core/styles';
import Archive from '../../UI/CustomSvgIcons/Archive';
import Check from '../../UI/CustomSvgIcons/Check';
import ChevronArrowBottom from '../../UI/CustomSvgIcons/ChevronArrowBottom';
import Desktop from '../../UI/CustomSvgIcons/Desktop';
import File from '../../UI/CustomSvgIcons/File';
import Folder from '../../UI/CustomSvgIcons/Folder';
import type { ExporterKey } from '../ShareDialog';

const useStyles = makeStyles(theme => ({
  fieldset: { border: 0, margin: 0, padding: 0, minWidth: 0 },
  legend: { padding: 0, marginBottom: 4, fontWeight: 700, fontSize: 15 },
  intro: { margin: '0 0 12px', fontSize: 13, lineHeight: 1.4, color: theme.palette.text.secondary },
  cards: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
    gap: 8,
    '@media (max-width: 520px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
  },
  label: { minWidth: 0, display: 'flex', position: 'relative', height: '100%' },
  radio: {
    position: 'absolute',
    width: 1,
    height: 1,
    padding: 0,
    margin: 0,
    opacity: 0,
    '&:focus-visible + span': { outline: '2px solid ' + theme.palette.primary.main, outlineOffset: 2 },
    '&:disabled + span': { opacity: 0.62, cursor: 'default' },
  },
  card: {
    boxSizing: 'border-box',
    display: 'flex',
    width: '100%',
    minWidth: 0,
    flexDirection: 'column',
    justifyContent: 'flex-start',
    gap: 5,
    padding: '10px 11px 11px',
    textAlign: 'left',
    cursor: 'pointer',
    border: '1px solid ' + theme.palette.divider,
    borderRadius: 'var(--loneforge-chrome-radius, 6px)',
    backgroundColor: theme.palette.background.paper,
    '&:hover': { backgroundColor: theme.palette.action.hover },
  },
  selected: {
    borderColor: theme.palette.primary.main,
    backgroundColor: "transparent",
    backgroundImage: "var(--lf-glass-selection)",
    boxShadow: "var(--lf-glass-soft-rim)",
  },
  top: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  icon: { display: 'inline-flex', color: theme.palette.text.secondary, '& svg': { fontSize: 19 } },
  check: { display: 'inline-flex', color: theme.palette.primary.main, '& svg': { fontSize: 15 } },
  labelText: { fontSize: 14, lineHeight: 1.3, fontWeight: 700 },
  detail: { fontSize: 12, lineHeight: 1.4, color: theme.palette.text.secondary },
  disclosure: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    border: 0,
    padding: '6px 4px',
    margin: '8px 0 4px',
    minHeight: 30,
    background: 'none',
    color: theme.palette.text.secondary,
    font: 'inherit',
    fontSize: 13,
    cursor: 'pointer',
    '&:focus-visible': { outline: '2px solid ' + theme.palette.primary.main, outlineOffset: 2 },
    '&:disabled': { opacity: 0.62, cursor: 'default' },
  },
  advanced: { marginBottom: 4 },
  chevron: { display: 'inline-flex', '& svg': { fontSize: 15 } },
  chevronOpen: { transform: 'rotate(180deg)' },
}));

const quickFormats: Array<ExporterKey> = ['singlehtmlexport', 'webexport', 'portablewindowsexport'];
const manualFormats: Array<ExporterKey> = ['electronexport', 'cordovaexport'];

function getFormat(key: ExporterKey): { title: React.Node, detail: React.Node, icon: React.Node } {
  switch (key) {
    case 'singlehtmlexport':
      return { title: <Trans>Single HTML file</Trans>, detail: <Trans>One Play.html to share. Opens offline in a browser.</Trans>, icon: <File /> };
    case 'portablewindowsexport':
      return { title: <Trans>Portable Windows</Trans>, detail: <Trans>A Windows x64 ZIP. Extract it and open Play.exe.</Trans>, icon: <Archive /> };
    case 'electronexport':
      return { title: <Trans>Desktop source</Trans>, detail: <Trans>Electron files for manual packaging.</Trans>, icon: <Desktop /> };
    case 'cordovaexport':
      return { title: <Trans>Mobile source</Trans>, detail: <Trans>Cordova files for manual Android or iOS builds.</Trans>, icon: <Folder /> };
    default:
      return { title: <Trans>HTML5 folder</Trans>, detail: <Trans>Separate web files for hosting or larger games.</Trans>, icon: <Folder /> };
  }
}

type Props = {|
  availableKeys: Array<ExporterKey>,
  selectedKey: ExporterKey,
  onSelect: (key: ExporterKey) => void,
  disabled: boolean,
|};

export default function LocalExportFormats({ availableKeys, selectedKey, onSelect, disabled }: Props): React.Node {
  const classes = useStyles();
  const [advancedOpen, setAdvancedOpen] = React.useState(false);
  const showAdvanced = advancedOpen || manualFormats.includes(selectedKey);

  const card = (key: ExporterKey) => {
    if (!availableKeys.includes(key)) return null;
    const { title, detail, icon } = getFormat(key);
    const selected = key === selectedKey;
    const id = 'local-export-' + key;
    return (
      <label key={key} id={id} className={classes.label}>
        <input
          className={classes.radio}
          type="radio"
          name="loneforge-export-format"
          checked={selected}
          aria-labelledby={id + '-name'}
          aria-describedby={id + '-detail'}
          onChange={() => onSelect(key)}
        />
        <span className={'loneforge-export-card ' + classes.card + (selected ? ' ' + classes.selected : '')}>
          <span className={classes.top} aria-hidden="true">
            <span className={classes.icon}>{icon}</span>
            {selected && <span className={classes.check + " lf-glass-accent-icon"}><Check /></span>}
          </span>
          <span className={classes.labelText} id={id + '-name'}>{title}</span>
          <span className={classes.detail} id={id + '-detail'}>{detail}</span>
        </span>
      </label>
    );
  };

  return (
    <fieldset className={classes.fieldset} disabled={disabled}>
      <legend className={classes.legend}><Trans>Choose an export format</Trans></legend>
      <p className={classes.intro}><Trans>Export to this computer. No account needed.</Trans></p>
      <div className={classes.cards}>{quickFormats.map(card)}</div>
      {manualFormats.some(key => availableKeys.includes(key)) && (
        <>
          <button
            type="button"
            className={classes.disclosure}
            aria-expanded={showAdvanced}
            aria-controls="local-export-manual-options"
            onClick={() => {
              if (showAdvanced && manualFormats.includes(selectedKey)) {
                const first = quickFormats.find(key => availableKeys.includes(key));
                if (first) onSelect(first);
              }
              setAdvancedOpen(!showAdvanced);
            }}
          >
            <span className={'loneforge-export-chevron ' + classes.chevron + (showAdvanced ? ' ' + classes.chevronOpen : '')} aria-hidden="true">
              <ChevronArrowBottom />
            </span>
            <Trans>Manual packaging</Trans>
          </button>
          <div id="local-export-manual-options" hidden={!showAdvanced} className={classes.advanced}>
            <div className={classes.cards}>{manualFormats.map(card)}</div>
          </div>
        </>
      )}
    </fieldset>
  );
}
