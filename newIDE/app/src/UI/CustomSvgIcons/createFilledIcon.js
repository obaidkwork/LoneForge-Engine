import React from 'react';
import SvgIcon from '@material-ui/core/SvgIcon';

export default function createFilledIcon(name, path) {
  const Icon = React.memo(React.forwardRef((props, ref) => (
    <SvgIcon {...props} ref={ref} viewBox="0 0 24 24">
      <path d={path} fillRule="evenodd" />
    </SvgIcon>
  )));
  Icon.displayName = name;
  return Icon;
}
