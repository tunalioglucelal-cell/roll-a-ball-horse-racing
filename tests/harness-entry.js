/* TEST: gerçek host mantığı + sahte AdMob/App eklentileri (tarayıcıda reklam senaryoları için) */
import { createHost } from '../src/host.js';
import { createMockAdMob, createMockApp } from './mocks.js';
/* global __ADS_CONFIG__ */
const clock = { offset: 0 };
const AdMob = createMockAdMob(), App = createMockApp();
const host = createHost({ AdMob, App, game: window.RAB_GAME, config: __ADS_CONFIG__, now: () => Date.now() + clock.offset });
window.RAB_HOST = host.api;
window.__harness = { AdMob, App, host, clock };
host.start();
