// @flow
import { createGdevelopTheme } from '../CreateTheme';

import styles from './LoneForgeLightThemeVariables.json';
import './LoneForgeLightThemeVariables.css';

export default createGdevelopTheme({
  styles,
  rootClassNameIdentifier: 'LoneForgeLightTheme',
  paletteType: 'light',
  logoSrc: 'res/loneforge-wide-light.svg',
});
