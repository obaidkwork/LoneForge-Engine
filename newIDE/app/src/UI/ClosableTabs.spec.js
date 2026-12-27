/**
 * @jest-environment jsdom
 */
// @flow
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { ClosableTab } from './ClosableTabs';
import Home from './CustomSvgIcons/Home';
import Scene from './CustomSvgIcons/Scene';
import Events from './CustomSvgIcons/Events';
import classes from './ClosableTabs.module.css';

// The menu implementation is independent of the tab chrome.
jest.mock('./Menu/ContextMenu', () => {
  const React = require('react');
  return React.forwardRef(() => null);
});

describe('LoneForge document tabs', () => {
  let container;
  let root;

  const handlers = () => ({
    onClose: jest.fn(),
    onCloseOthers: jest.fn(),
    onCloseAll: jest.fn(),
    onClick: jest.fn(),
    onActivated: jest.fn(),
    onHover: jest.fn(),
  });

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    global.IS_REACT_ACT_ENVIRONMENT = true;
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  });

  it('keeps the non-draggable class on active and inactive tabs, including Home', () => {
    const renderTabs = active =>
      act(() =>
        root.render(
          <>
            <ClosableTab
              id="tab-home"
              icon={<Home />}
              active={active === 'home'}
              closable={false}
              label={null}
              maxWidth={38}
              {...handlers()}
            />
            <ClosableTab
              id="tab-scene"
              icon={<Scene />}
              active={active === 'scene'}
              closable
              label="Scene"
              maxWidth={180}
              {...handlers()}
            />
            <ClosableTab
              id="tab-events"
              icon={<Events />}
              active={active === 'events'}
              closable
              label="Scene (Events)"
              maxWidth={180}
              {...handlers()}
            />
          </>
        )
      );

    for (const activeId of ['home', 'scene', 'events']) {
      renderTabs(activeId);
      const tabs = container.querySelectorAll('[data-lf-editor-tab="true"]');
      expect(tabs.length).toBe(3);
      tabs.forEach(tab => {
        expect(tab.classList.contains('title-bar-non-draggable-part')).toBe(true);
        expect(tab.classList.contains(classes.tab)).toBe(true);
        const active = tab.id === 'tab-' + activeId;
        expect(tab.classList.contains(classes.active)).toBe(active);
        expect(tab.getAttribute('data-lf-tab-active')).toBe(String(active));
        const button = container.querySelector('#' + tab.id + '-button');
        expect(button.getAttribute('aria-pressed')).toBe(String(active));
      });
      expect(container.querySelector('#tab-home-close-button')).toBeNull();
    }
  });

  it('retains independent select, middle-click and close controls', () => {
    const callbacks = handlers();
    act(() =>
      root.render(
        <ClosableTab
          {...callbacks}
          id="tab-events"
          icon={<Events />}
          label="Scene (Events)"
          closable
          active
          maxWidth={180}
        />
      )
    );
    const tabButton = container.querySelector('#tab-events-button');
    const closeButton = container.querySelector('#tab-events-close-button');
    expect(tabButton.textContent).toContain('Scene (Events)');
    expect(closeButton.getAttribute('aria-label')).toBe('Close Scene (Events)');
    expect(closeButton.querySelector('svg[data-phosphor-icon="x"]')).not.toBeNull();

    act(() => tabButton.click());
    expect(callbacks.onClick).toHaveBeenCalledTimes(1);
    expect(callbacks.onClose).not.toHaveBeenCalled();

    act(() =>
      tabButton.dispatchEvent(
        new MouseEvent('auxclick', { bubbles: true, button: 1 })
      )
    );
    act(() => closeButton.click());
    expect(callbacks.onClose).toHaveBeenCalledTimes(2);
    expect(callbacks.onClick).toHaveBeenCalledTimes(1);
  });
});