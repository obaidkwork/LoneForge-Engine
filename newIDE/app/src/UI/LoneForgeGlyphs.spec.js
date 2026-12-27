// @flow
import {
  serializeToJSObject,
  unserializeFromJSObject,
} from '../Utils/Serializer';
import {
  getBehaviorGlyphSrc,
  getInstructionGlyphSrc,
  getObjectTypeGlyphSrc,
  getObjectThumbnailGlyphSrc,
  getResourceTypeGlyphSrc,
} from './LoneForgeGlyphs';

describe('LoneForge editor glyphs', () => {
  it.each([
    ['Sprite', 'sprite'],
    ['TiledSpriteObject::TiledSprite', 'tiled-sprite'],
    ['PanelSpriteObject::PanelSprite', 'panel'],
    ['TextObject::Text', 'text'],
    ['ParticleSystem::ParticleEmitter', 'particles'],
    ['Scene3D::Cube3DObject', 'cube'],
  ])('uses a filled glyph for %s', (type, glyph) => {
    expect(getObjectTypeGlyphSrc(type, 'legacy.png')).toBe(
      `res/loneforge-glyphs/${glyph}_black.svg`
    );
  });

  it('gives tiled sprites a different filled illustration than tile maps', () => {
    expect(getObjectTypeGlyphSrc('TiledSpriteObject::TiledSprite', ''))
      .toBe('res/loneforge-glyphs/tiled-sprite_black.svg');
    expect(getObjectTypeGlyphSrc('TileMap::TileMap', ''))
      .toBe('res/loneforge-glyphs/tiles_black.svg');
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

describe('LoneForge bundled behavior glyphs', () => {
  it.each([
    [
      'AnimatableCapability::AnimatableBehavior',
      'res/actions/animation24.png',
      'animation',
    ],
    [
      'EffectCapability::EffectBehavior',
      'res/actions/effect_black.svg',
      'palette',
    ],
    [
      'FlippableCapability::FlippableBehavior',
      'res/actions/flipX24.png',
      'flip',
    ],
    [
      'OpacityCapability::OpacityBehavior',
      'res/actions/opacity24.png',
      'opacity',
    ],
    [
      'ResizableCapability::ResizableBehavior',
      'res/actions/scale24_black.png',
      'scale',
    ],
    [
      'ScalableCapability::ScalableBehavior',
      'res/actions/scale24_black.png',
      'scale',
    ],
    [
      'TextContainerCapability::TextContainerBehavior',
      'res/conditions/text24_black.png',
      'text',
    ],
    [
      'AnchorBehavior::AnchorBehavior',
      'CppPlatform/Extensions/AnchorIcon.png',
      'anchor',
    ],
    [
      'DestroyOutsideBehavior::DestroyOutside',
      'CppPlatform/Extensions/destroyoutsideicon.png',
      'trash',
    ],
    [
      'DraggableBehavior::Draggable',
      'CppPlatform/Extensions/draggableicon.png',
      'drag',
    ],
    [
      'PathfindingBehavior::PathfindingBehavior',
      'CppPlatform/Extensions/pathfinding-character.svg',
      'path',
    ],
    [
      'PathfindingBehavior::PathfindingObstacleBehavior',
      'CppPlatform/Extensions/pathfinding-obstacle.svg',
      'wall',
    ],
    [
      'PhysicsBehavior::PhysicsBehavior',
      'res/physics-deprecated32.png',
      'physics',
    ],
    [
      'PlatformBehavior::PlatformerObjectBehavior',
      'CppPlatform/Extensions/platformerobjecticon.png',
      'run',
    ],
    [
      'PlatformBehavior::PlatformBehavior',
      'CppPlatform/Extensions/platformicon.png',
      'platform',
    ],
    [
      'TopDownMovementBehavior::TopDownMovementBehavior',
      'CppPlatform/Extensions/topdownmovementicon.png',
      'direction',
    ],
    ['Scene3D::Base3DBehavior', 'res/conditions/3d_box.svg', 'cube'],
    [
      'InterfaceElement::InterfaceElement',
      'res/conditions/surObjet24.png',
      'interface',
    ],
    [
      'Lighting::LightObstacleBehavior',
      'CppPlatform/Extensions/lightObstacleIcon32.png',
      'light',
    ],
    [
      'NavMeshPathfinding::NavMeshCharacterBehavior',
      'JsPlatform/Extensions/nav-mesh-character.svg',
      'path',
    ],
    [
      'NavMeshPathfinding::NavMeshObstacleBehavior',
      'JsPlatform/Extensions/nav-mesh-obstacle.svg',
      'wall',
    ],
    ['Physics2::Physics2Behavior', 'res/physics32.png', 'physics'],
    [
      'Physics3D::Physics3DBehavior',
      'JsPlatform/Extensions/physics3d.svg',
      'physics',
    ],
    [
      'Physics3D::PhysicsCharacter3D',
      'JsPlatform/Extensions/physics_character3d.svg',
      'run',
    ],
    [
      'Physics3D::PhysicsCar3D',
      'JsPlatform/Extensions/physics_car3d.svg',
      'car',
    ],
    ['SaveState::SaveConfiguration', 'res/actions/saveUp.svg', 'save'],
    ['TileMap::TileMapBehavior', 'JsPlatform/Extensions/tile_map.svg', 'tiles'],
    [
      'Tween::TweenBehavior',
      'JsPlatform/Extensions/tween_behavior32.png',
      'animation',
    ],
  ])('uses the exact bundled glyph for %s', (type, src, name) => {
    expect(getBehaviorGlyphSrc(type, src)).toBe(
      `res/loneforge-glyphs/${name}_black.svg`
    );
    expect(getBehaviorGlyphSrc(type, src, true)).toBe(src);
  });

  it('preserves community or custom artwork even if the type or path collides', () => {
    const custom = 'data:image/svg+xml;base64,custom';
    const bundled = 'CppPlatform/Extensions/platformerobjecticon.png';
    expect(
      getBehaviorGlyphSrc('PlatformBehavior::PlatformerObjectBehavior', custom)
    ).toBe(custom);
    expect(getBehaviorGlyphSrc('Community::CustomBehavior', bundled)).toBe(
      bundled
    );
    expect(getBehaviorGlyphSrc('constructor', bundled)).toBe(bundled);
  });
});

it('covers every built-in native behavior exposed by the shipped core', () => {
  const gd = global.gd;
  const platform = gd.JsPlatform.get();
  const extensions = platform.getAllPlatformExtensions();
  for (let i = 0; i < extensions.size(); i++) {
    const extension = extensions.at(i);
    for (const type of extension.getBehaviorsTypes().toJSArray()) {
      const original = extension.getBehaviorMetadata(type).getIconFilename();
      expect(getBehaviorGlyphSrc(type, original)).not.toBe(original);
    }
  }
});

it('adds a native behavior and preserves it through project serialization', () => {
  const gd = global.gd;
  const project = gd.ProjectHelper.createNewGDJSProject();
  const reloaded = gd.ProjectHelper.createNewGDJSProject();
  const type = 'DraggableBehavior::Draggable';
  try {
    const scene = project.insertNewLayout('IconQA', 0);
    const object = scene
      .getObjects()
      .insertNewObject(project, 'Sprite', 'Player', 0);
    object.addNewBehavior(project, type, 'Drag');
    const metadata = gd.MetadataProvider.getBehaviorMetadata(
      project.getCurrentPlatform(),
      type
    );
    const original = metadata.getIconFilename();
    expect(
      getBehaviorGlyphSrc(type, original, project.hasEventsBasedBehavior(type))
    ).toBe('res/loneforge-glyphs/drag_black.svg');
    expect(metadata.getIconFilename()).toBe(original);
    const serialized = serializeToJSObject(project);
    unserializeFromJSObject(reloaded, serialized);
    const reopened = reloaded
      .getLayout('IconQA')
      .getObjects()
      .getObject('Player')
      .getBehavior('Drag');
    expect(reopened.getTypeName()).toBe(type);
    expect(
      gd.MetadataProvider.getBehaviorMetadata(
        reloaded.getCurrentPlatform(),
        type
      ).getIconFilename()
    ).toBe(original);
  } finally {
    project.delete();
    reloaded.delete();
  }
});

describe('LoneForge objects and resources panels', () => {
  it.each([
    ['Sprite', 'res/unknown32.png', 'sprite'],
    ['Sprite', '', 'sprite'],
    ['TiledSpriteObject::TiledSprite', 'res/unknown32.png', 'tiled-sprite'],
    ['TiledSpriteObject::TiledSprite', '', 'tiled-sprite'],
    ['PanelSpriteObject::PanelSprite', 'res/unknown32.png', 'panel'],
    ['PanelSpriteObject::PanelSprite', '', 'panel'],
    ['TextObject::Text', 'CppPlatform/Extensions/texticon24.png', 'text'],
    ['BBText::BBText', 'JsPlatform/Extensions/bbcode24.png', 'text'],
    [
      'BitmapText::BitmapTextObject',
      'JsPlatform/Extensions/bitmapfont24.png',
      'text',
    ],
    [
      'TextInput::TextInputObject',
      'JsPlatform/Extensions/text_input.svg',
      'textinput',
    ],
    [
      'TextEntryObject::TextEntry',
      'CppPlatform/Extensions/textentry.png',
      'textinput',
    ],
    [
      'ParticleSystem::ParticleEmitter',
      'CppPlatform/Extensions/particleSystemicon.png',
      'particles',
    ],
    [
      'PrimitiveDrawing::Drawer',
      'CppPlatform/Extensions/primitivedrawingicon.png',
      'shape',
    ],
    ['Video::VideoObject', 'JsPlatform/Extensions/videoicon24.png', 'video'],
    [
      'Lighting::LightObject',
      'CppPlatform/Extensions/lightIcon32.png',
      'light',
    ],
    ['Scene3D::Cube3DObject', 'JsPlatform/Extensions/3d_box.svg', 'cube'],
    ['Scene3D::Model3DObject', 'JsPlatform/Extensions/3d_model.svg', 'cube'],
    ['TileMap::TileMap', 'JsPlatform/Extensions/tile_map.svg', 'tiles'],
    ['TileMap::SimpleTileMap', 'res/unknown32.png', 'tiles'],
    ['TileMap::SimpleTileMap', '', 'tiles'],
    [
      'TileMap::CollisionMask',
      'JsPlatform/Extensions/tile_map_collision_mask24.svg',
      'collision',
    ],
    [
      'SpineObject::SpineObject',
      'JsPlatform/Extensions/spine.svg',
      'animation',
    ],
  ])('skins only the stock thumbnail for %s (%s)', (type, src, name) => {
    expect(getObjectThumbnailGlyphSrc(type, src)).toBe(
      `res/loneforge-glyphs/${name}_black.svg`
    );
    expect(getObjectThumbnailGlyphSrc(type, src, true)).toBe(src);
  });
  it('preserves existing resource artwork, generated model previews and custom types', () => {
    for (const src of [
      'file:///C:/Game/assets/player.png',
      'blob:local-model-preview',
      'data:image/png;base64,fixture',
      'https://example.invalid/custom.svg',
    ]) {
      expect(getObjectThumbnailGlyphSrc('Sprite', src)).toBe(src);
      expect(getObjectThumbnailGlyphSrc('Scene3D::Model3DObject', src)).toBe(
        src
      );
      expect(getObjectThumbnailGlyphSrc('Community::Widget', src)).toBe(src);
    }
    expect(getObjectTypeGlyphSrc('Scene3D::Custom', 'community.svg')).toBe(
      'community.svg'
    );
    expect(
      getObjectTypeGlyphSrc('Scene3D::Cube3DObject', 'custom.svg', true)
    ).toBe('custom.svg');
    expect(
      getObjectThumbnailGlyphSrc(
        'Community::Widget',
        'CppPlatform/Extensions/texticon24.png'
      )
    ).toBe('CppPlatform/Extensions/texticon24.png');
    expect(getObjectThumbnailGlyphSrc('Missing', 'res/unknown32.png')).toBe(
      'res/loneforge-glyphs/unknown_black.svg'
    );
  });
  it.each([
    ['audio', 'audio'],
    ['video', 'video'],
    ['font', 'text'],
    ['bitmapFont', 'text'],
    ['model3D', 'cube'],
    ['json', 'file'],
    ['tilemap', 'file'],
    ['javascript', 'code'],
  ])('uses filled stock resource icons for %s', (kind, name) => {
    expect(getResourceTypeGlyphSrc(kind)).toBe(
      `res/loneforge-glyphs/${name}_black.svg`
    );
  });
});
