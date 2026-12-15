import React from 'react';
import SvgIcon from '@material-ui/core/SvgIcon';

export default function createFilledIcon(name, path) {
  const Icon = React.memo(props => (
    <SvgIcon {...props} viewBox="0 0 24 24">
      <path d={path} fillRule="evenodd" />
    </SvgIcon>
  ));
  Icon.displayName = name;
  return Icon;
}
