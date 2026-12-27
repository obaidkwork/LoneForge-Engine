// @flow

export type IntegratedEngineNotes = {|
  upstreamVersion: string,
  firstLoneForgeVersion: string,
  source: string,
  sections: Array<{| title: string, bullets: Array<string> |}>,
|};

// Curated from the official GDevelop 5.7.290 release notes, integrated in
// LoneForge Preview.6. Keep this offline and scoped to features present in
// our shipped editor. Hosted features and separately distributed catalog
// updates are intentionally not listed as changes in the installed engine.
const integratedEngineNotes: IntegratedEngineNotes = {
  upstreamVersion: '5.7.290',
  firstLoneForgeVersion: '0.1.0-preview.6',
  source: 'https://github.com/4ian/GDevelop/releases/tag/v5.7.290',
  sections: [
    {
      title: 'Real-time scene editing',
      bullets: [
        'See object and layer effects directly in the 2D and 3D scene editors.',
        'The editor runs custom-object logic for a more accurate preview, including shape painter rendering and child-object movement.',
        'Open scenes share the real-time renderer to reduce memory usage.',
      ],
    },
    {
      title: 'Editor and game improvements',
      bullets: [
        '3D models can be tinted and faded using dithering, through properties and event actions.',
        'Read color values of Text, BBText and Bitmap Text objects in expressions.',
        'Resize Video objects using size actions and conditions.',
        'Choose the initial animation of both 2D and 3D object instances from the Properties panel.',
        'Reduced 3D model memory usage and improved 3D box shadow performance.',
        'The object creation dialog preserves its scroll position, and catalog searches use less memory.',
        'The scene editor uses its own loading indicator.',
      ],
    },
    {
      title: 'Fixes included in the engine',
      bullets: [
        'Real-time editor selection, drag duplication, context menus, non-square grids, instance creation and Z order behave more reliably.',
        'Fixed blank 2D views at distant zoom levels, resource reload crashes and layer far-plane updates in 3D.',
        'Fixed Windows modifier-key detection when left and right Shift, Ctrl or Alt keys are held together.',
        'Hot-reload now correctly applies undone changes and handles added or overridden behaviors, including WebAssembly-based behaviors.',
        'Tile maps no longer crash when WebGL is unavailable, and tile map tools avoid editing while panning.',
        'Fixed image duplication, repeated file extensions and shared animation frames when editing local project sprites in Piskel.',
        'Corrected text instance size resets and debugger display of variables with reserved-looking names.',
        'Fixed bloom producing black frames at high brightness and animated 3D models disappearing when moved away from their initial pose.',
        'Fixed duplicated textures shared between 3D models on mobile exports and improved Electron/Node detection for projects using non-CommonJS require implementations.',
      ],
    },
  ],
};

export const getIntegratedEngineNotes = (
  upstreamVersion: string
): ?IntegratedEngineNotes =>
  upstreamVersion === integratedEngineNotes.upstreamVersion
    ? integratedEngineNotes
    : null;
