// @flow
import { t } from '@lingui/macro';
import { type I18n as I18nType } from '@lingui/core';
import * as React from 'react';
import ButtonBase from '@material-ui/core/ButtonBase';
import ContextMenu, { type ContextMenuInterface } from './Menu/ContextMenu';
import { useLongTouch } from '../Utils/UseLongTouch';
import { LONG_PRESS_DELAY_ON_HELD_ITEM } from './DragAndDrop/TouchDragDelay';
import GDevelopThemeContext from './Theme/GDevelopThemeContext';
import { dataObjectToProps, type HTMLDataset } from '../Utils/HTMLDataset';
import createPhosphorIcon from './CustomSvgIcons/createPhosphorIcon';
import classes from './ClosableTabs.module.css';
import useForceUpdate from '../Utils/UseForceUpdate';

const WINDOW_NON_DRAGGABLE_PART_CLASS_NAME = 'title-bar-non-draggable-part';

// The compact tab-dismiss control uses the filled path of Phosphor's bold X,
// rather than the boxed X used for general panels, to avoid visual clutter.
const TabCloseIcon = createPhosphorIcon('TabCloseIcon', 'x', [
  ['M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z'],
]);

const styles = {
  tabContentContainer: {
    width: '100%',
    position: 'relative',
    textAlign: 'initial',
    minHeight: 0,
    display: 'flex',
    flex: 1,
  },
};

type TabContentContainerProps = {|
  active: boolean,
  removePointerEvents?: boolean,
  children: React.Node,
|};

/**
 * Contains the content of a tab. Two important things:
 *
 * 1) Instead of setting the "height" of hidden tabs to "0", we set "display" to "none" to avoid
 * messing with components (in particular components where you can scroll: when collapsed because of height=0,
 * they will lose they scrolling position).
 *
 * 2) shouldComponentUpdate is used to avoid updating the content of a tab that is not selected.
 */
export class TabContentContainer extends React.Component<TabContentContainerProps> {
  shouldComponentUpdate(nextProps: TabContentContainerProps): any {
    return this.props.active || nextProps.active;
  }

  render(): any {
    const { children, active } = this.props;
    return (
      <div
        style={{
          ...styles.tabContentContainer,
          ...(active ? undefined : { display: 'none' }),
          pointerEvents: this.props.removePointerEvents ? 'none' : 'all',
        }}
      >
        {children}
      </div>
    );
  }
}

type ClosableTabsProps = {|
  hideLabels?: boolean,
  renderTabs: ({| containerWidth: number |}) => React.Node,
|};

export const ClosableTabs = ({
  hideLabels,
  renderTabs,
}: ClosableTabsProps): React.MixedElement => {
  const forceUpdate = useForceUpdate();
  const containerRef = React.useRef<?HTMLDivElement>(null);
  const tabItemContainerStyle = {
    maxWidth: '100%', // Tabs should take all width
    flex: 1,
    display: hideLabels ? 'none' : 'flex',
    flexWrap: 'nowrap', // Single line of tab...
    overflowX: 'overlay', // ...scroll horizontally if needed
    overflowY: 'hidden', // ...never scroll vertically (useful on Safari)
    marginTop: 3, // Inset the tabs above and below the title-bar row.
    paddingBottom: 3,
  };

  const onScroll = React.useCallback((event: WheelEvent) => {
    const divElement = containerRef.current;
    if (divElement) {
      divElement.scrollLeft += event.deltaY;
    }
  }, []);

  const containerWidth = containerRef.current
    ? containerRef.current.clientWidth
    : null;

  React.useLayoutEffect(
    () => {
      // Force a re-render the first time after we know the container width.
      forceUpdate();
    },
    [forceUpdate]
  );

  return (
    <div
      ref={containerRef}
      className={`almost-invisible-scrollbar ${classes.strip}`}
      style={tabItemContainerStyle}
      onWheel={onScroll}
    >
      {containerWidth !== null ? renderTabs({ containerWidth }) : null}
    </div>
  );
};

export type ClosableTabProps = {|
  id?: string,
  data?: HTMLDataset,
  active: boolean,
  label: ?React.Node,
  icon: ?React.Node,
  renderCustomIcon?: ?(brightness: number) => React.Node,
  closable: boolean,
  onClose: () => void,
  onCloseOthers: () => void,
  onCloseAll: () => void,
  onPopOut?: ?() => void,
  popOutEnabled?: boolean,
  onClick: () => void,
  onActivated: () => void,
  onHover: (boolean, options: {| isLabelTruncated: boolean |}) => void,
  maxWidth: number,
|};

export function ClosableTab({
  id,
  data,
  active,
  onClose,
  onCloseOthers,
  onCloseAll,
  onPopOut,
  popOutEnabled = true,
  label,
  icon,
  renderCustomIcon,
  closable,
  onClick,
  onActivated,
  onHover,
  maxWidth,
}: ClosableTabProps): React.Node {
  React.useEffect(
    () => {
      if (active) {
        onActivated();
      }
    },
    [active, onActivated]
  );
  const contextMenu = React.useRef<?ContextMenuInterface>(null);
  const spanLabelRef = React.useRef<?HTMLSpanElement>(null);
  const [isLabelTruncated, setIsLabelTruncated] = React.useState(false);

  React.useEffect(
    () => {
      if (maxWidth && spanLabelRef.current) {
        setIsLabelTruncated(
          spanLabelRef.current.scrollWidth > spanLabelRef.current.clientWidth
        );
      }
      // Update when maxWidth changes.
    },
    [maxWidth]
  );

  // $FlowFixMe[missing-local-annot]
  const openContextMenu = event => {
    event.preventDefault();
    event.stopPropagation();
    if (contextMenu.current) {
      contextMenu.current.open(event.clientX, event.clientY);
    }
  };

  const closeOnMiddleClick = React.useCallback(
    // $FlowFixMe[missing-local-annot]
    event => {
      if (event.nativeEvent && event.nativeEvent.button === 1) {
        onClose();
      }
    },
    [onClose]
  );

  // Allow a long press to show the context menu
  const { contextMenuProps: longTouchForContextMenuProps } = useLongTouch(
    React.useCallback(
      event => {
        if (contextMenu.current) {
          contextMenu.current.open(event.clientX, event.clientY);
        }
      },
      [contextMenu]
    ),
    // Tabs are held before being dragged.
    { delay: LONG_PRESS_DELAY_ON_HELD_ITEM }
  );

  const gdevelopTheme = React.useContext(GDevelopThemeContext);

  const brightness =
    gdevelopTheme.palette.type === 'dark'
      ? active
        ? 0.978
        : 0.776
      : active
      ? 0.022
      : 0.224;

  const labelMaxWidth = Math.max(
    0.1, // Avoid a negative max-width when many tabs are open.
    (maxWidth || 320) -
      (closable ? 28 : 0) -
      (icon || renderCustomIcon ? 26 : 0) -
      16 // Button padding, border and spacing between tabs.
  );

  return (
    <React.Fragment>
      <span
        id={id}
        // Keep title-bar window dragging disabled for the actual tab, even
        // when the tab is active and styled with the glass material.
        className={`${WINDOW_NON_DRAGGABLE_PART_CLASS_NAME} ${classes.tab} ${active ? classes.active : ''}`}
        data-lf-editor-tab="true"
        data-lf-tab-active={active ? 'true' : 'false'}
        style={{
          '--lf-tab-fallback-rest': gdevelopTheme.closableTabs.backgroundColor,
          '--lf-tab-fallback-active': gdevelopTheme.closableTabs.selectedBackgroundColor,
          '--lf-tab-fallback-text': gdevelopTheme.closableTabs.textColor,
          '--lf-tab-fallback-selected-text': gdevelopTheme.closableTabs.selectedTextColor,
          '--lf-tab-fallback-accent': gdevelopTheme.closableTabs.selectedBorderColor,
        }}
        onMouseEnter={() => onHover(true, { isLabelTruncated })}
        onMouseLeave={() => onHover(false, { isLabelTruncated })}
      >
        <ButtonBase
          className={classes.tabButton}
          aria-pressed={active}
          onClick={onClick}
          onAuxClick={closable ? closeOnMiddleClick : undefined}
          onContextMenu={openContextMenu}
          data-active={active ? 'true' : undefined}
          id={id ? `${id}-button` : undefined}
          {...dataObjectToProps(data)}
          {...longTouchForContextMenuProps}
          focusRipple
          // If the touch ripple is not disabled, the dragged preview will
          // use the size of the ripple and it will be too big.
          disableTouchRipple
        >
          <span
            className={classes.labelAndIcon}
            style={{
              height: gdevelopTheme.closableTabs.height - 2,
              fontFamily: gdevelopTheme.closableTabs.fontFamily,
            }}
          >
            {icon || renderCustomIcon ? (
              <span className={classes.tabIcon}>
                {renderCustomIcon ? renderCustomIcon(brightness) : icon}
              </span>
            ) : null}
            {label && (
              <span
                ref={spanLabelRef}
                className={classes.tabLabel}
                style={{ maxWidth: labelMaxWidth }}
              >
                {label}
              </span>
            )}
          </span>
        </ButtonBase>
        {closable && (
          <ButtonBase
            id={id ? `${id}-close-button` : undefined}
            aria-label={typeof label === 'string' ? `Close ${label}` : 'Close tab'}
            className={classes.closeButton}
            onClick={onClose}
            onAuxClick={closeOnMiddleClick}
            onContextMenu={openContextMenu}
            {...longTouchForContextMenuProps}
            focusRipple
          >
            <TabCloseIcon />
          </ButtonBase>
        )}
      </span>
      <ContextMenu
        ref={contextMenu}
        buildMenuTemplate={(i18n: I18nType) => [
          {
            label: i18n._(t`Close`),
            click: onClose,
            enabled: closable,
          },
          {
            label: i18n._(t`Close others`),
            click: onCloseOthers,
          },
          {
            label: i18n._(t`Close all`),
            click: onCloseAll,
          },
          ...(onPopOut
            ? [
                { type: 'separator' },
                {
                  label: i18n._(t`Pop out in a separate window (beta)`),
                  click: onPopOut,
                  enabled: closable && popOutEnabled,
                },
              ]
            : []),
        ]}
      />
    </React.Fragment>
  );
}
