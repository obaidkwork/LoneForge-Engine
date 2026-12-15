// @flow
import * as React from 'react';
import GDevelopThemeContext from '../UI/Theme/GDevelopThemeContext';

type Props = {|
  borderRadius?: number,
|};

/**
 * Adds a checkered background to the container element.
 * This component is made to be used as background for sprite editors
 * and previews. Example usage:
 * ```
 * <ContainerElement>
 *   <CheckeredBackground />
 *   <SpriteResource />
 *   (... and any overlays ...)
 * </ContainerElement>
 * ```
 *
 * If while using this, the background overflows out of the parent element
 * (or it just doesn't work as expected), ensure that the parent element and
 * at least one of the sibling elements have `position: relative` set.
 */
const CheckeredBackground = ({ borderRadius }: Props): React.MixedElement => {
  const theme = React.useContext(GDevelopThemeContext);
  const useThemeChecker = theme.uiRootClassName.startsWith('LoneForge');
  const backgroundStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    borderRadius: useThemeChecker ? 0 : borderRadius,
    background: useThemeChecker
      ? 'conic-gradient(var(--loneforge-check-tile) 25%, var(--loneforge-check-base) 0 50%, var(--loneforge-check-tile) 0 75%, var(--loneforge-check-base) 0) 0 0 / 16px 16px'
      : 'url("res/transparentback.png") repeat',
    filter: useThemeChecker ? 'none' : theme.imagePreview.backgroundFilter || 'none',
  };

  return <div style={backgroundStyle} />;
};

export default CheckeredBackground;
