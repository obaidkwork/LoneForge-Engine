// @flow
import * as React from 'react';

const NS = 'http://www.w3.org/2000/svg';

// One gradient definition per document, shared by the semantic accent-icon
// CSS.  Popped-out editor panels have a separate document.
export const useLoneForgeAccentPaint = (portalContainer: ?HTMLElement) => {
  React.useLayoutEffect(() => {
    const doc = portalContainer ? portalContainer.ownerDocument : document;
    if (!doc.body || doc.getElementById('lf-amber-icon-definitions')) return;
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('id', 'lf-amber-icon-definitions');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('style', 'position:absolute;pointer-events:none;overflow:hidden');
    const defs = doc.createElementNS(NS, 'defs');
    const createGradient = (id: string, colors: string[]) => {
      const gradient = doc.createElementNS(NS, 'linearGradient');
      gradient.setAttribute('id', id);
      gradient.setAttribute('x1', '0%'); gradient.setAttribute('y1', '0%');
      gradient.setAttribute('x2', '45%'); gradient.setAttribute('y2', '100%');
      colors.forEach((color, index) => {
        const stop = doc.createElementNS(NS, 'stop');
        stop.setAttribute('offset', String(index / (colors.length - 1)));
        stop.setAttribute('stop-color', color);
        gradient.appendChild(stop);
      });
      defs.appendChild(gradient);
    };
    createGradient('lf-amber-icon-dark', ['#FFE1B2', '#FBA02A', '#F78E22']);
    createGradient('lf-amber-icon-light', ['#B36A16', '#8A4A00', '#6B3500']);
    svg.appendChild(defs);
    doc.body.appendChild(svg);
  }, [portalContainer]);
};
