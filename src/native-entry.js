/* Android'de oyuna eklenen köprü. Tarayıcıda (Capacitor yerel değilse) hiçbir şey yapmaz. */
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { AdMob } from '@capacitor-community/admob';
import { createHost } from './host.js';

/* global __ADS_CONFIG__ */
(function boot() {
  if (!Capacitor.isNativePlatform() || !window.RAB_GAME) return;
  const host = createHost({ AdMob, App, game: window.RAB_GAME, config: __ADS_CONFIG__ });
  window.RAB_HOST = host.api;
  host.start().catch(() => {});
})();
