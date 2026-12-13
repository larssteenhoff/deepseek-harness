/** Logs mux socket lifecycles and gateway stream-dispatch entry/exit to find pended awaits. */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ws = require('/Users/macultra/Applications/Harness.app/Contents/Resources/app.asar/dsh/node_modules/ws');
const proto = ws.WebSocketServer.prototype;
const origHandleUpgrade = proto.handleUpgrade;
proto.handleUpgrade = function handleUpgrade(req, socket, head, callback) {
  return origHandleUpgrade.call(this, req, socket, head, (websocket) => {
    const openedAt = Date.now();
    const addr = (req.socket?.remoteAddress ?? '?') + ':' + (req.socket?.remotePort ?? 0);
    const tag = addr.startsWith('192.168.2.25') ? 'P' : 'M';
    console.log('probe open ' + tag + ' ' + addr);
    websocket.on('message', (data) => {
      let frame;
      try { frame = JSON.parse(String(data)); } catch { return; }
      if (frame.type === 'open') console.log('probe up ' + tag + ' ' + (frame.streamId ?? '?') + ' ' + frame.endpoint);
      else console.log('probe frame ' + tag + ' ' + frame.type + ' ' + (frame.streamId ?? ''));
    });
    const origSend = websocket.send.bind(websocket);
    websocket.send = (data, options, callback) => {
      let label = 'binary';
      try { const f = JSON.parse(String(data)); label = f.type + ' ' + (f.streamId ?? ''); } catch { label = 'raw'; }
      const size = String(data).length;
      console.log('probe down ' + tag + ' ' + size + 'B ' + label);
      return origSend(data, options, (error) => {
        console.log('probe flush ' + tag + ' ' + size + 'B ' + label + (error ? ' ERR ' + error.message : ' ok'));
        return callback?.(error);
      });
    };
    websocket.on('error', (error) => console.log('probe error ' + tag + ' ' + addr + ' ' + error.message));
    websocket.on('close', (code, reason) => {
      console.log('probe close ' + tag + ' ' + addr + ' code=' + code + ' reason=' + (reason?.toString() ?? '') + ' life=' + (Date.now() - openedAt) + 'ms');
    });
    callback(websocket);
  });
};
export function apply(ctx) {
  ctx.inject(['typertGateway'], (c) => {
    const g = c.typertGateway;
    if (g === void 0) return;
    for (const name of ['openWireStream', 'prepareInvocation', 'resolveReceiverContext', 'openStream']) {
      if (typeof g[name] !== 'function') continue;
      const orig = g[name].bind(g);
      g[name] = (...args) => {
        const label = args[0]?.endpoint ?? args[0]?.namespace ?? '?';
        console.log('gw enter ' + name + ' ' + label);
        const result = orig(...args);
        if (result !== null && typeof result.then === 'function') {
          result.then(() => console.log('gw exit ' + name + ' ' + label), (error) => console.log('gw fail ' + name + ' ' + label + ' ' + error.message));
        }
        return result;
      };
    }
  });
}
