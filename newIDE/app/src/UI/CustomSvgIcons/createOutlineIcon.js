import React from 'react';
import SvgIcon from '@material-ui/core/SvgIcon';

// The 24-unit grid leaves optical padding while the surrounding control
// still owns the rendered size, active color and accessibility label.
export default function createOutlineIcon(name, path) {
  const Icon = React.memo(props => (
    <SvgIcon {...props} viewBox="0 0 24 24">
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </SvgIcon>
  ));
  Icon.displayName = name;
  return Icon;
}
