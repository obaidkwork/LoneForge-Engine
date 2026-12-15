// @flow
import {
  getInstructionGlyphSrc,
  getObjectTypeGlyphSrc,
} from './LoneForgeGlyphs';

describe('LoneForge editor glyphs', () => {
  it.each([
    ['Sprite', 'sprite'],
    ['TiledSpriteObject::TiledSprite', 'tiles'],
    ['PanelSpriteObject::PanelSprite', 'panel'],
    ['TextObject::Text', 'text'],
    ['ParticleSystem::ParticleEmitter', 'particles'],
    ['Scene3D::Cube3DObject', 'cube'],
  ])('uses a filled glyph for %s', (type, glyph) => {
    expect(getObjectTypeGlyphSrc(type, 'legacy.png')).toBe(
      `res/loneforge-glyphs/${glyph}_black.svg`
    );
  });

  it('preserves third-party object artwork', () => {
    const icon = 'https://example.invalid/custom-character.svg';
    expect(getObjectTypeGlyphSrc('Custom::Character', icon)).toBe(icon);
    expect(getObjectTypeGlyphSrc('constructor', icon)).toBe(icon);
  });

  it('uses a semantic event symbol rather than a legacy image', () => {
    expect(
      getInstructionGlyphSrc(
        'TimerElapsed',
        'res/actions/time.png',
        'condition'
      )
    ).toBe('res/loneforge-glyphs/clock_black.svg');
    expect(
      getInstructionGlyphSrc('SetX', 'res/actions/position24_black.png')
    ).toBe('res/loneforge-glyphs/position_black.svg');
  });

  it('uses distinct fallbacks for missing or custom metadata', () => {
    expect(
      getInstructionGlyphSrc('Extension::Available', undefined, 'condition')
    ).toBe('res/loneforge-glyphs/condition_black.svg');
    expect(
      getInstructionGlyphSrc('Extension::Prepare', 'data:image/svg+xml,test')
    ).toBe('res/loneforge-glyphs/action_black.svg');
    expect(
      getInstructionGlyphSrc('Extension::Compute', undefined, 'expression')
    ).toBe('res/loneforge-glyphs/expression_black.svg');
  });
});
