import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import AddComment from './AddComment';
import AddEvent from './AddEvent';
import AddSubEvent from './AddSubEvent';
import Events from './Events';
import Floppy from './Floppy';
import Grid from './Grid';
import Grid2d from './Grid2d';
import ObjectGroup from './ObjectGroup';
import Object2d from './Object2d';
import Grid3d from './Grid3d';
import Home from './Home';
import Preview from './Preview';
import ChevronArrowRight from './ChevronArrowRight';
import ChevronArrowBottom from './ChevronArrowBottom';
import ChevronArrowLeft from './ChevronArrowLeft';
import ChevronArrowTop from './ChevronArrowTop';
import ArrowHeadRight from './ArrowHeadRight';
import ArrowHeadBottom from './ArrowHeadBottom';
import Behavior from './Behavior';
import CheckboxChecked from './CheckboxChecked';
import CheckboxUnchecked from './CheckboxUnchecked';
import Cloud from './Cloud';
import Computer from './Computer';
import Visibility from './Visibility';
import VisibilityOff from './VisibilityOff';

describe('LoneForge filled icons', () => {
  test.each([
    Home,
    Floppy,
    Preview,
    Grid,
    Grid2d,
    ObjectGroup,
    Object2d,
    Grid3d,
    Events,
    AddEvent,
    AddSubEvent,
    AddComment,
    ChevronArrowRight,
    ChevronArrowBottom,
    ChevronArrowLeft,
    ChevronArrowTop,
    ArrowHeadRight,
    ArrowHeadBottom,
    Behavior,
    CheckboxChecked,
    CheckboxUnchecked,
    Cloud,
    Computer,
    Visibility,
    VisibilityOff,
  ])('uses consistent geometry while forwarding control props', Icon => {
    const svg = renderToStaticMarkup(
      <Icon className="test-icon" titleAccess="Test icon" />
    );
    expect(svg).toContain('viewBox="0 0 256 256"');
    expect(svg).toContain('data-phosphor-icon=');
    expect(svg).toContain('<path');
    expect(svg).not.toContain('stroke=');
    expect(svg).toContain('test-icon');
    expect(svg).toContain('<title>Test icon</title>');
  });

  test('never allows a tree chevron to crop the native Phosphor viewBox', () => {
    const svg = renderToStaticMarkup(<ChevronArrowRight viewBox="2 2 12 12" />);
    expect(svg).toContain('viewBox="0 0 256 256"');
    expect(svg).not.toContain('2 2 12 12');
  });

  test('keeps the grid, 2D and object groups controls visually distinct', () => {
    const variants = [Grid, Grid2d, ObjectGroup].map(Icon =>
      renderToStaticMarkup(<Icon />).match(/ d="[^"]+"/g).join('')
    );
    expect(new Set(variants).size).toBe(variants.length);
    expect(renderToStaticMarkup(<Grid />)).toContain('data-phosphor-icon="grid-nine"');
    expect(renderToStaticMarkup(<ObjectGroup />)).toContain('data-phosphor-icon="bounding-box"');
  });

  test('keeps the add-event actions visually distinct', () => {
    const variants = [AddEvent, AddSubEvent, AddComment].map(Icon =>
      renderToStaticMarkup(<Icon />)
    );
    expect(new Set(variants).size).toBe(variants.length);
  });
});
