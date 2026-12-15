import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import AddComment from './AddComment';
import AddEvent from './AddEvent';
import AddSubEvent from './AddSubEvent';
import Events from './Events';
import Floppy from './Floppy';
import Grid2d from './Grid2d';
import Grid3d from './Grid3d';
import Home from './Home';
import Preview from './Preview';

describe('LoneForge outline icons', () => {
  test.each([Home, Floppy, Preview, Grid2d, Grid3d, Events, AddEvent, AddSubEvent, AddComment])(
    'uses consistent geometry while forwarding control props',
    Icon => {
      const svg = renderToStaticMarkup(
        <Icon className="test-icon" titleAccess="Test icon" />
      );
      expect(svg).toContain('viewBox="0 0 24 24"');
      expect(svg).toContain('stroke="currentColor"');
      expect(svg).toContain('stroke-width="1.65"');
      expect(svg).toContain('test-icon');
      expect(svg).toContain('<title>Test icon</title>');
    }
  );

  test('keeps the add-event actions visually distinct', () => {
    const variants = [AddEvent, AddSubEvent, AddComment].map(Icon =>
      renderToStaticMarkup(<Icon />)
    );
    expect(new Set(variants).size).toBe(variants.length);
  });
});
