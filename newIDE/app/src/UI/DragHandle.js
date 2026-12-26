// @flow
import React from 'react';
import MUIDragHandleIcon from './CustomSvgIcons/DragHandle';

const styles = {
  handle: {
    display: 'flex',
    cursor: 'move',
  },
  disabledHandle: {
    display: 'flex',
    opacity: 0.4,
  },
  handleColor: 'currentColor',
};

type Props = {|
  disabled?: boolean,
  color?: string,
|};

export const DragHandleIcon = (props: Props): React.MixedElement => (
  <span style={props.disabled ? styles.disabledHandle : styles.handle}>
    <MUIDragHandleIcon htmlColor={props.color || styles.handleColor} />
  </span>
);
