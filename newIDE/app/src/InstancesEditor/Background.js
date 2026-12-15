// @flow
import * as PIXI from 'pixi.js-legacy';

type Props = {
  width: number,
  height: number,
  layout: gdLayout | null,
};

// One tiny generated checker per theme, shared by canvases in this renderer.
const checkerTextures = new Map();

export default class Background {
  _themeClass: ?string;
  // $FlowFixMe[value-as-type]
  _checkeredBackground: PIXI.TilingSprite;

  constructor({ width, height, layout }: Props) {
    this._checkeredBackground = new PIXI.TilingSprite(
      new PIXI.Texture(PIXI.Texture.from('res/transparentback.png')),
      width,
      height
    );
    this._checkeredBackground.tint = 0x444444;
    this._checkeredBackground.visible = !layout;
  }

  resize(width: number, height: number) {
    this._checkeredBackground.width = width;
    this._checkeredBackground.height = height;
  }

  // $FlowFixMe[value-as-type]
  getPixiObject(): PIXI.TilingSprite {
    return this._checkeredBackground;
  }

  render() {
    if (!this._checkeredBackground.visible) return;
    const { body } = document;
    if (!body || this._themeClass === body.className) return;
    this._themeClass = body.className;
    if (!this._themeClass.startsWith('LoneForge')) return;

    let texture = checkerTextures.get(this._themeClass);
    if (!texture) {
      const style = window.getComputedStyle(body);
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 16;
      const context = canvas.getContext('2d');
      if (!context) return;
      context.fillStyle = style.getPropertyValue('--loneforge-check-base').trim();
      context.fillRect(0, 0, 16, 16);
      context.fillStyle = style.getPropertyValue('--loneforge-check-tile').trim();
      context.fillRect(8, 0, 8, 8);
      context.fillRect(0, 8, 8, 8);
      texture = PIXI.Texture.from(canvas);
      checkerTextures.set(this._themeClass, texture);
    }
    this._checkeredBackground.texture = texture;
    this._checkeredBackground.tint = 0xffffff;
  }
}
