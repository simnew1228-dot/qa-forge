'use strict';
const { contextBridge, ipcRenderer } = require('electron');

// Only these IPC channels can be used from the page.
const INVOKE = new Set([
  'app:info', 'app:relaunch', 'settings:get', 'settings:set',
  'services:status', 'services:action', 'setup:run', 'setup:finish',
  'content:roadmap', 'content:tracks', 'content:track', 'content:exercise', 'content:projects', 'content:project',
  'progress:get', 'progress:roadmap', 'progress:saveCode', 'progress:join', 'progress:reset',
  'run:exercise', 'sql:query', 'sql:schema', 'mongo:run', 'mongo:collections', 'demo:info',
  'updater:status', 'updater:check', 'updater:download', 'updater:install',
  'shell:open', 'shell:openPath', 'clipboard:write',
]);
const EVENTS = new Set(['services:update', 'setup:log', 'updater:event', 'app:error']);

contextBridge.exposeInMainWorld('qa', {
  invoke(channel, ...args) {
    if (!INVOKE.has(channel)) return Promise.reject(new Error(`Blocked IPC channel: ${channel}`));
    return ipcRenderer.invoke(channel, ...args);
  },
  on(channel, cb) {
    if (!EVENTS.has(channel)) throw new Error(`Blocked IPC event: ${channel}`);
    const fn = (_e, payload) => cb(payload);
    ipcRenderer.on(channel, fn);
    return () => ipcRenderer.removeListener(channel, fn);
  },
});
