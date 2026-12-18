
const fs = require('node:fs');
const { promises: fsp, constants } = fs;
const path = require('node:path');

const MAX_INPUT_BYTES = 32 * 1024 * 1024;
const media = {
  image: { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' },
  audio: { '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' },
};
const fallback = reason => new Error(reason + ' Use the standard HTML5 export instead.');
// Pixi compiles shader bindings at runtime; the document still forbids remote scripts and connections.
const documentPolicy = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; " +
  "img-src data: blob:; media-src data: blob:; font-src data: blob:; connect-src data: blob:; " +
  "base-uri 'none'; form-action 'none'; object-src 'none'; worker-src 'none'";
const ignoredWebFiles = new Set(['manifest.webmanifest', 'service-worker.js']);

function inlineScript(input) {
  return '<script>\n' + input.replace(/<\/script/gi, match => '<\\/' + match.slice(2)) + '\n</script>';
}
function mediaType(resource) {
  return media[resource.kind]?.[path.extname(resource.file).toLowerCase()];
}

async function buildSingleHtml(gameDirectory) {
  const root = await fsp.realpath(gameDirectory);
  const seen = new Set();
  let bytes = 0;
  function validateName(file) {
    if (typeof file !== 'string' || /[\\:\u0000-\u001f?#]/.test(file) ||
      file.split('/').some(p => !p || p === '.' || p === '..' || /[ .]$/.test(p))) {
      throw fallback('This game includes an external or unsupported file reference.');
    }
  }
  async function read(file) {
    validateName(file);
    const from = path.join(root, ...file.split('/'));
    const info = await fsp.lstat(from).catch(error => {
      if (error.code === 'ENOENT') throw fallback('A required local file is missing: ' + file + '.');
      throw error;
    });
    const resolved = await fsp.realpath(from);
    if (!info.isFile() || path.relative(root, resolved).replace(/\\/g, '/') !== file) {
      throw fallback('This game includes an unsupported file link.');
    }
    bytes += info.size;
    if (bytes > MAX_INPUT_BYTES) throw fallback('This game exceeds the 32 MiB single-file input limit.');
    seen.add(file);
    return fsp.readFile(from);
  }
  async function rejectUnexpectedFiles(directory = '') {
    for (const item of await fsp.readdir(path.join(root, directory), { withFileTypes: true })) {
      const file = path.posix.join(directory, item.name);
      if (item.isDirectory()) await rejectUnexpectedFiles(file);
      else if (!item.isFile() || (!seen.has(file) && !ignoredWebFiles.has(file))) {
        throw fallback('This game needs a separate file: ' + file + '.');
      }
    }
  }
  const html = (await read('index.html')).toString('utf8')
    .replace(/<link\s+rel="manifest"\s+href="manifest\.webmanifest"\s*\/?>/gi, '');
  const scriptTag = /<script\s+src="([^"]+)"(?:\s+crossorigin="anonymous")?\s*><\/script>/gi;
  const scripts = [...html.matchAll(scriptTag)];
  const remaining = html.replace(scriptTag, '');
  if (!scripts.some(match => match[1] === 'data.js') ||
    /<(?:link|base|iframe|object|embed)\b|<(?:script|img|video|audio|source)\b[^>]*\s(?:src|href)\s*=/i.test(remaining)) {
    throw fallback('This game uses an unsupported web export template or linked file.');
  }
  const originalNotice = await fsp.lstat(path.join(root, 'LICENSE.GDevelop.txt')).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (!originalNotice) throw fallback('The web runtime license notice is missing.');
  const notice = (await read('LICENSE.GDevelop.txt')).toString('utf8').replace(/--/g, '—');
  let cursor = 0;
  const parts = [];
  for (const match of scripts) {
    const file = match[1];
    let source = (await read(file)).toString('utf8').replace(/^\s*\/\/[#@] sourceMappingURL=.*$/gm, '');
    if (/^code\d+\.js$/.test(file) &&
      (/\buserFunc\w*\b/.test(source) || /\bgdjs\.evtTools\.(?:network\b|window\.openURL\b)/.test(source))) {
      throw fallback('This game uses custom JavaScript events, network actions, or external links.');
    }
    if (file === 'data.js') {
      const matchData = /^gdjs\.projectData\s*=\s*(\{[\s\S]*\});\s*(gdjs\.runtimeGameOptions\s*=[\s\S]*)$/.exec(source.trim());
      if (!matchData) throw fallback('This game has an unsupported runtime data format.');
      let project;
      try {
        project = JSON.parse(matchData[1]);
      } catch (_) {
        throw fallback('This game has an unsupported runtime data format.');
      }
      if (!Array.isArray(project.resources?.resources)) throw fallback('This game has an unsupported resource list.');
      const embedded = new Map();
      for (const resource of project.resources.resources) {
        if (!resource || typeof resource.file !== 'string' || !mediaType(resource)) {
          throw fallback('Only local PNG, JPEG, WebP, GIF, WAV, MP3 and Ogg resources can be embedded.');
        }
        const mime = mediaType(resource);
        const key = mime + ':' + resource.file;
        if (!embedded.has(key)) embedded.set(key, 'data:' + mime + ';base64,' + (await read(resource.file)).toString('base64'));
        resource.file = embedded.get(key);
      }
      source = 'gdjs.projectData = ' + JSON.stringify(project).replace(/</g, '\\u003c') + ';\n' + matchData[2];
    }
    parts.push(html.slice(cursor, match.index), inlineScript(source));
    cursor = match.index + match[0].length;
  }
  parts.push(html.slice(cursor));
  await rejectUnexpectedFiles();
  const output = parts.join('').replace(/<head>/i, '<head>\n<meta http-equiv="Content-Security-Policy" content="' +
    documentPolicy + '">\n<!--\n' + notice + '\n-->');
  if (!output.includes('http-equiv="Content-Security-Policy"')) throw fallback('This game has an unsupported web template.');
  return output;
}

async function packageSingleHtml({ gameDirectory, outputDirectory }) {
  const content = await buildSingleHtml(gameDirectory);
  const destination = await fsp.realpath(outputDirectory);
  if (!(await fsp.stat(destination)).isDirectory()) throw new Error('Choose an existing output folder.');
  const scratch = await fsp.mkdtemp(path.join(destination, '.loneforge-html-'));
  const staged = path.join(scratch, 'Play.html');
  try {
    await fsp.writeFile(staged, content, { flag: 'wx' });
    for (let n = 1; n <= 1000; n++) {
      const target = path.join(destination, n === 1 ? 'Play.html' : 'Play (' + n + ').html');
      try {
        await fsp.link(staged, target);
        return target;
      } catch (error) {
        if (error.code === 'EEXIST') continue;
        if (!['EPERM', 'ENOSYS', 'ENOTSUP', 'EOPNOTSUPP', 'EXDEV'].includes(error.code)) throw error;
        try {
          await fsp.copyFile(staged, target, constants.COPYFILE_EXCL);
          return target;
        } catch (copyError) {
          if (copyError.code !== 'EEXIST') throw copyError;
        }
      }
    }
    throw new Error('Too many exports in this folder. Choose another folder.');
  } finally {
    await fsp.rm(scratch, { recursive: true, force: true });
  }
}
module.exports = { buildSingleHtml, packageSingleHtml };
