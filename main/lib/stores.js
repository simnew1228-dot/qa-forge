'use strict';
const path = require('path');
const { readJson, writeJson, deepMerge } = require('./util');

const CONFIG_DEFAULTS = {
  setupComplete: false,
  learnerName: '',
  languages: ['python', 'javascript', 'typescript'],
  postgres: { mode: 'embedded', port: 54329, password: '', externalUrl: '' },
  mongo: { mode: 'embedded', port: 27027, externalUrl: '', binaryPath: '' },
  browser: { channel: 'msedge', headed: false, slowMo: 300 },
  python: { path: '' },
  updates: { autoCheck: true },
  ui: { lastRoute: '', unlockAll: false },
};

const PROGRESS_DEFAULTS = {
  roadmap: {},       // nodeId -> 'done' | 'learning' | 'skip'
  exercises: {},     // 'track/exercise' -> { status, lang, code: {lang: src}, attempts, completedAt, updatedAt }
  joined: [],        // track ids
  activity: [],      // ISO dates (YYYY-MM-DD) with any activity, for the streak
  last: null,        // { track, exercise }
};

/** Settings and learner progress, both JSON files in the user's profile. */
class Stores {
  constructor(dataRoot) {
    this.configFile = path.join(dataRoot, 'config.json');
    this.progressFile = path.join(dataRoot, 'progress.json');
    this.config = readJson(this.configFile, CONFIG_DEFAULTS);
    this.progress = readJson(this.progressFile, PROGRESS_DEFAULTS);
  }

  getConfig() { return this.config; }

  saveConfig(patch) {
    if (patch) deepMerge(this.config, patch);
    writeJson(this.configFile, this.config);
    return this.config;
  }

  getProgress() { return this.progress; }

  saveProgress() { writeJson(this.progressFile, this.progress); return this.progress; }

  touchActivity() {
    const today = new Date().toISOString().slice(0, 10);
    if (!this.progress.activity.includes(today)) {
      this.progress.activity.push(today);
      this.progress.activity = this.progress.activity.slice(-400);
    }
  }

  setRoadmap(nodeId, status) {
    if (!status || status === 'pending') delete this.progress.roadmap[nodeId];
    else this.progress.roadmap[nodeId] = status;
    this.touchActivity();
    return this.saveProgress();
  }

  joinTrack(trackId) {
    if (!this.progress.joined.includes(trackId)) this.progress.joined.push(trackId);
    return this.saveProgress();
  }

  saveCode(key, lang, code) {
    const e = this.progress.exercises[key] || (this.progress.exercises[key] = { status: 'started', code: {}, attempts: 0 });
    e.code[lang] = code;
    e.lang = lang;
    e.updatedAt = new Date().toISOString();
    const [track, exercise] = key.split('/');
    this.progress.last = { track, exercise };
    if (!this.progress.joined.includes(track)) this.progress.joined.push(track);
    return this.saveProgress();
  }

  recordAttempt(key, lang, code, passed) {
    const e = this.progress.exercises[key] || (this.progress.exercises[key] = { status: 'started', code: {}, attempts: 0 });
    e.code[lang] = code;
    e.lang = lang;
    e.attempts = (e.attempts || 0) + 1;
    e.updatedAt = new Date().toISOString();
    if (passed && e.status !== 'completed') { e.status = 'completed'; e.completedAt = e.updatedAt; }
    if (passed) { e.passedLangs = Array.from(new Set([...(e.passedLangs || []), lang])); }
    const [track, exercise] = key.split('/');
    this.progress.last = { track, exercise };
    if (!this.progress.joined.includes(track)) this.progress.joined.push(track);
    this.touchActivity();
    return this.saveProgress();
  }

  resetProgress() {
    this.progress = structuredClone(PROGRESS_DEFAULTS);
    return this.saveProgress();
  }
}

module.exports = { Stores, CONFIG_DEFAULTS };
