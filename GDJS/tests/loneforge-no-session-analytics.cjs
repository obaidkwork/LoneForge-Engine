const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const runtimePath = process.argv[2] || path.join(
  __dirname, '../../newIDE/app/resources/GDJS/Runtime/runtimegame.js'
);
const runtime = fs.readFileSync(runtimePath, 'utf8');
assert.doesNotMatch(runtime, /analytics\/session|GDJS-internal-player-uuid|_setupSessionMetrics/);

const forbidden = () => { throw new Error('Legacy session metrics must not access storage or the network'); };
const sandbox = {
  gdjs: { Logger: class {} },
  fetch: forbidden,
  localStorage: { getItem: forbidden, setItem: forbidden },
};
vm.runInNewContext(runtime, sandbox, { filename: 'runtimegame.js' });

const game = Object.create(sandbox.gdjs.RuntimeGame.prototype);
game.enableMetrics(true);
game.sendSessionHit();
assert.equal(game.getSessionId(), null);
assert.equal(game.getPlayerId(), null);
console.log('LoneForge runtime has no game session analytics or tracking ID transport');
