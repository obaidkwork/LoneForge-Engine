// @flow
import * as React from 'react';
import { type GDevelopTheme } from '.';
import LoneForgeLightTheme from './LoneForgeLightTheme';

const GDevelopThemeContext: React.Context<any> = React.createContext<GDevelopTheme>(
  LoneForgeLightTheme.gdevelopTheme
);

export default GDevelopThemeContext;
