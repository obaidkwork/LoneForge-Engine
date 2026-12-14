// @flow
import { createGdevelopTheme } from '../CreateTheme';

import styles from './LoneForgeDarkThemeVariables.json';
import './LoneForgeDarkThemeVariables.css';

export default createGdevelopTheme({
  styles,
  rootClassNameIdentifier: 'LoneForgeDarkTheme',
  paletteType: 'dark',
  logoSrc: 'res/loneforge-wide-dark.svg',
});
