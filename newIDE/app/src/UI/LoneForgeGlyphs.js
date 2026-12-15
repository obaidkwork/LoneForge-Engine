// @flow
// Presentation-only glyphs. Keep object/instruction metadata and project assets
// intact so extension updates and project serialization remain upstream-compatible.
const glyph = (name: string): string =>
  `res/loneforge-glyphs/${name}_black.svg`;

const objectTypeGlyphs: { [string]: string } = {
  Sprite: 'sprite',
  TiledSpriteObject: 'tiles',
  PanelSpriteObject: 'panel',
  TileMap: 'tiles',
  TextObject: 'text',
  BBText: 'text',
  BitmapText: 'text',
  TextInput: 'textinput',
  TextEntryObject: 'textinput',
  ParticleSystem: 'particles',
  PrimitiveDrawing: 'shape',
  Video: 'video',
  Lighting: 'light',
  '3D': 'cube',
  Scene3D: 'cube',
  Spine: 'animation',
};

export const getObjectTypeGlyphSrc = (
  type: string,
  originalSrc: string
): string => {
  const [namespace] = type.split('::');
  if (!Object.prototype.hasOwnProperty.call(objectTypeGlyphs, namespace)) {
    return originalSrc;
  }
  return glyph(objectTypeGlyphs[namespace]);
};

type InstructionKind = 'condition' | 'action' | 'expression' | 'folder';

// Legacy file stems are only semantic hints: the images themselves aren't
// displayed. Type identifiers also handle missing icons and user extensions.
const instructionFamilies: Array<[RegExp, string]> = [
  [/collision|overlap|distance|separat|ecarter/, 'collision'],
  [/animation|animat|frame|sprite/, 'animation'],
  [/camera|zoom|viewport/, 'camera'],
  [/variable|array|structure/, 'variables'],
  [/keyboard|mouse|touch|joystick|gamepad|input|souris|clavier/, 'input'],
  [/sound|music|audio|volume|son24/, 'audio'],
  [
    /opacity|visible|visibility|hide|show|invisible|afficher|cacher/,
    'visibility',
  ],
  [/color|background|fillpath|couleur|tint|effect/, 'palette'],
  [/timer|time|clock|wait|pause|temps/, 'clock'],
  [/position|coordinate|origin|center|centre|translate/, 'position'],
  [
    /direction|angle|rotate|rotation|force|velocity|acceleration|move|movement/,
    'direction',
  ],
  [/text|font|character|string|texte/, 'text'],
  [/scene|layout|layer|calque/, 'scene'],
  [/delete|remove|destroy|supprim/, 'trash'],
  [/create|add|ajout/, 'plus'],
];

export const getInstructionGlyphSrc = (
  type: string,
  originalSrc: ?string,
  fallback: InstructionKind = 'action'
): string => {
  const fileName =
    originalSrc && !originalSrc.startsWith('data:')
      ? (originalSrc.split('/').pop() || '').split(/[?#]/)[0]
      : '';
  const matches = instructionFamilies.find(([pattern]) => {
    return (
      pattern.test(fileName.toLowerCase()) || pattern.test(type.toLowerCase())
    );
  });
  return glyph(matches ? matches[1] : fallback);
};
