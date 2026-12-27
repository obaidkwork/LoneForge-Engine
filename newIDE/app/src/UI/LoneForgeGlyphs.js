// @flow
// Presentation-only glyphs. Keep object/instruction metadata and project assets
// intact so extension updates and project serialization remain upstream-compatible.
const glyph = (name: string): string =>
  `res/loneforge-glyphs/${name}_black.svg`;

// Exact built-in object types: project-authored objects keep their own artwork.
const objectTypeGlyphs: { [string]: string } = {
  Sprite: 'sprite',
  'TiledSpriteObject::TiledSprite': 'tiled-sprite',
  'PanelSpriteObject::PanelSprite': 'panel',
  'TextObject::Text': 'text',
  'BBText::BBText': 'text',
  'BitmapText::BitmapTextObject': 'text',
  'TextInput::TextInputObject': 'textinput',
  'TextEntryObject::TextEntry': 'textinput',
  'ParticleSystem::ParticleEmitter': 'particles',
  'PrimitiveDrawing::Drawer': 'shape',
  'Video::VideoObject': 'video',
  'Lighting::LightObject': 'light',
  'Scene3D::Cube3DObject': 'cube',
  'Scene3D::Model3DObject': 'cube',
  'TileMap::TileMap': 'tiles',
  'TileMap::SimpleTileMap': 'tiles',
  'TileMap::CollisionMask': 'collision',
  'SpineObject::SpineObject': 'animation',
};

export const getObjectTypeGlyphSrc = (
  type: string,
  originalSrc: string,
  isProjectObject: boolean = false
): string => {
  if (
    isProjectObject ||
    !Object.prototype.hasOwnProperty.call(objectTypeGlyphs, type)
  )
    return originalSrc;
  return glyph(objectTypeGlyphs[type]);
};

// The instance renderer can return a project image or generated model preview.
// Replace only exact stock thumbnails for the corresponding built-in object,
// never arbitrary paths, actual textures, or an events-based object's artwork.
const objectStockThumbnails: { [string]: Array<string> } = {
  Sprite: ['res/unknown32.png', ''],
  'TiledSpriteObject::TiledSprite': ['res/unknown32.png', ''],
  'PanelSpriteObject::PanelSprite': ['res/unknown32.png', ''],
  'TextObject::Text': ['CppPlatform/Extensions/texticon24.png'],
  'BBText::BBText': ['JsPlatform/Extensions/bbcode24.png'],
  'BitmapText::BitmapTextObject': ['JsPlatform/Extensions/bitmapfont24.png'],
  'TextInput::TextInputObject': ['JsPlatform/Extensions/text_input.svg'],
  'TextEntryObject::TextEntry': ['CppPlatform/Extensions/textentry.png'],
  'ParticleSystem::ParticleEmitter': [
    'CppPlatform/Extensions/particleSystemicon.png',
  ],
  'PrimitiveDrawing::Drawer': [
    'CppPlatform/Extensions/primitivedrawingicon.png',
  ],
  'Video::VideoObject': ['JsPlatform/Extensions/videoicon24.png'],
  'Lighting::LightObject': ['CppPlatform/Extensions/lightIcon32.png'],
  'Scene3D::Cube3DObject': ['JsPlatform/Extensions/3d_box.svg'],
  'Scene3D::Model3DObject': ['JsPlatform/Extensions/3d_model.svg'],
  'TileMap::TileMap': ['JsPlatform/Extensions/tile_map.svg'],
  'TileMap::SimpleTileMap': ['res/unknown32.png', ''],
  'TileMap::CollisionMask': [
    'JsPlatform/Extensions/tile_map_collision_mask24.svg',
  ],
  'SpineObject::SpineObject': ['JsPlatform/Extensions/spine.svg'],
};

export const getObjectThumbnailGlyphSrc = (
  type: string,
  originalSrc: ?string,
  isProjectObject: boolean = false
): ?string => {
  if (isProjectObject) return originalSrc;
  if (
    originalSrc != null &&
    Object.prototype.hasOwnProperty.call(objectStockThumbnails, type) &&
    objectStockThumbnails[type].includes(originalSrc)
  )
    return glyph(objectTypeGlyphs[type]);
  if (originalSrc === 'res/unknown32.png') return glyph('unknown');
  return originalSrc;
};

export const getResourceTypeGlyphSrc = (kind: string): string => {
  switch (kind) {
    case 'audio':
      return glyph('audio');
    case 'video':
      return glyph('video');
    case 'font':
    case 'bitmapFont':
      return glyph('text');
    case 'model3D':
      return glyph('cube');
    case 'javascript':
      return glyph('code');
    case 'json':
    case 'tilemap':
    case 'tileset':
    case 'atlas':
    case 'spine':
      return glyph('file');
    default:
      return glyph('unknown');
  }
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

// Only replace exact bundled behavior metadata pairs. Project-defined and
// catalog artwork stays untouched, as does the metadata used for serialization.
const builtinBehaviorGlyphs: { [string]: [string, string] } = {
  'AnimatableCapability::AnimatableBehavior': [
    'res/actions/animation24.png',
    'animation',
  ],
  'EffectCapability::EffectBehavior': [
    'res/actions/effect_black.svg',
    'palette',
  ],
  'FlippableCapability::FlippableBehavior': ['res/actions/flipX24.png', 'flip'],
  'OpacityCapability::OpacityBehavior': [
    'res/actions/opacity24.png',
    'opacity',
  ],
  'ResizableCapability::ResizableBehavior': [
    'res/actions/scale24_black.png',
    'scale',
  ],
  'ScalableCapability::ScalableBehavior': [
    'res/actions/scale24_black.png',
    'scale',
  ],
  'TextContainerCapability::TextContainerBehavior': [
    'res/conditions/text24_black.png',
    'text',
  ],
  'AnchorBehavior::AnchorBehavior': [
    'CppPlatform/Extensions/AnchorIcon.png',
    'anchor',
  ],
  'DestroyOutsideBehavior::DestroyOutside': [
    'CppPlatform/Extensions/destroyoutsideicon.png',
    'trash',
  ],
  'DraggableBehavior::Draggable': [
    'CppPlatform/Extensions/draggableicon.png',
    'drag',
  ],
  'PathfindingBehavior::PathfindingBehavior': [
    'CppPlatform/Extensions/pathfinding-character.svg',
    'path',
  ],
  'PathfindingBehavior::PathfindingObstacleBehavior': [
    'CppPlatform/Extensions/pathfinding-obstacle.svg',
    'wall',
  ],
  'PhysicsBehavior::PhysicsBehavior': [
    'res/physics-deprecated32.png',
    'physics',
  ],
  'PlatformBehavior::PlatformerObjectBehavior': [
    'CppPlatform/Extensions/platformerobjecticon.png',
    'run',
  ],
  'PlatformBehavior::PlatformBehavior': [
    'CppPlatform/Extensions/platformicon.png',
    'platform',
  ],
  'TopDownMovementBehavior::TopDownMovementBehavior': [
    'CppPlatform/Extensions/topdownmovementicon.png',
    'direction',
  ],
  'Scene3D::Base3DBehavior': ['res/conditions/3d_box.svg', 'cube'],
  'InterfaceElement::InterfaceElement': [
    'res/conditions/surObjet24.png',
    'interface',
  ],
  'Lighting::LightObstacleBehavior': [
    'CppPlatform/Extensions/lightObstacleIcon32.png',
    'light',
  ],
  'NavMeshPathfinding::NavMeshCharacterBehavior': [
    'JsPlatform/Extensions/nav-mesh-character.svg',
    'path',
  ],
  'NavMeshPathfinding::NavMeshObstacleBehavior': [
    'JsPlatform/Extensions/nav-mesh-obstacle.svg',
    'wall',
  ],
  'Physics2::Physics2Behavior': ['res/physics32.png', 'physics'],
  'Physics3D::Physics3DBehavior': [
    'JsPlatform/Extensions/physics3d.svg',
    'physics',
  ],
  'Physics3D::PhysicsCharacter3D': [
    'JsPlatform/Extensions/physics_character3d.svg',
    'run',
  ],
  'Physics3D::PhysicsCar3D': ['JsPlatform/Extensions/physics_car3d.svg', 'car'],
  'SaveState::SaveConfiguration': ['res/actions/saveUp.svg', 'save'],
  'TileMap::TileMapBehavior': ['JsPlatform/Extensions/tile_map.svg', 'tiles'],
  'Tween::TweenBehavior': [
    'JsPlatform/Extensions/tween_behavior32.png',
    'animation',
  ],
};

export const getBehaviorGlyphSrc = (
  type: string,
  originalSrc: string,
  isProjectBehavior: boolean = false
): string => {
  if (
    isProjectBehavior ||
    !Object.prototype.hasOwnProperty.call(builtinBehaviorGlyphs, type)
  )
    return originalSrc;
  const [expectedSrc, icon] = builtinBehaviorGlyphs[type];
  return originalSrc === expectedSrc ? glyph(icon) : originalSrc;
};

export const isLoneForgeGlyphSrc = (src: string): boolean =>
  src.startsWith('res/loneforge-glyphs/');
