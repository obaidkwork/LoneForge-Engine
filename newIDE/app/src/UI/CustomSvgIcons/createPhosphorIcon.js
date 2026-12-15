import React from 'react';
import SvgIcon from '@material-ui/core/SvgIcon';

// Phosphor Icons (MIT), @phosphor-icons/core 2.1.1. See res/loneforge-glyphs/LICENSE.phosphor.txt.
export default function createPhosphorIcon(name, slug, paths) {
  const Icon = React.memo(
    React.forwardRef((props, ref) => (
      <SvgIcon
        {...props}
        ref={ref}
        viewBox="0 0 256 256"
        data-phosphor-icon={slug}
      >
        {paths.map(([d, fillRule, clipRule], index) => (
          <path key={index} d={d} fillRule={fillRule} clipRule={clipRule} />
        ))}
      </SvgIcon>
    ))
  );
  Icon.displayName = name;
  return Icon;
}
