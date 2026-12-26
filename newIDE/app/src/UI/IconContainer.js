// @flow
import { isLoneForgeGlyphSrc } from './LoneForgeGlyphs';
import * as React from 'react';
import { CorsAwareImage } from './CorsAwareImage';
import GDevelopThemeContext from './Theme/GDevelopThemeContext';

export const iconWithBackgroundStyle = {
  background: 'linear-gradient(45deg, #FFFFFF33, #FFFFFF)',
  borderRadius: 'var(--loneforge-chrome-radius, 4px)',
};

const styles = {
  iconBackground: {
    display: 'inline',
    textAlign: 'center',
  },
  icon: iconWithBackgroundStyle,
};

type Props = {|
  src: string,
  alt: string,
  size: number,
|};

/**
 * Display the specified icon with a background so that it's suitable
 * for display anywhere with a consistent style.
 */
export const IconContainer = ({
  src,
  alt,
  size,
}: Props): React.MixedElement => {
  const padding = size > 24 ? 4 : 2;
  const theme = React.useContext(GDevelopThemeContext);
  const isGlyph = isLoneForgeGlyphSrc(src);
  return (
    <span style={styles.iconBackground}>
      <CorsAwareImage
        style={{
          ...(isGlyph
            ? {
                filter: theme.palette.type === 'dark' ? 'invert(1)' : undefined,
              }
            : styles.icon),
          padding,
          width: size - 2 * padding,
          height: size - 2 * padding,
        }}
        src={src}
        alt={alt}
      />
    </span>
  );
};
