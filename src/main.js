import './style.css';
import './redesign.css';
import './status-social.css';
import './line-inspired.css';
import './chat-extras.css';
import './mobile-composer.css';
import './desktop-fullscreen.css';
import './layout-repair.css';
import {createUI} from './ui.js';
import {Capacitor} from '@capacitor/core';
// Keep the chat composer visible above the mobile virtual keyboard.
function syncMobileViewport(){
 if(window.innerWidth>560)return;
 const height=Math.round(window.visualViewport?.height||window.innerHeight);
 if(height>180)document.documentElement.style.setProperty('--crodyto-viewport-height',height+'px');
}
window.visualViewport?.addEventListener('resize',syncMobileViewport);
window.addEventListener('resize',syncMobileViewport);
syncMobileViewport();
const demo = new URLSearchParams(location.search).has('demo');
const mount=document.getElementById('app');
try {
  const {createService}=await import(demo?'./services/demo.js':'./services/realtime.js');
  const service=await createService();
  createUI(mount,service,{demo});
} catch(error) {
  console.error(error);
  mount.innerHTML='<main class="boot-error"><h1>Could not start Crodyto Chats</h1><p>Verify Firebase Authentication and Realtime Database permissions. Your data has not been deleted.</p><button onclick="location.reload()">Retry</button><p><a href="?demo=1">Preview the interface without Firebase</a></p></main>';
}
// The bundled Android app already ships its own assets; a web Service Worker can keep stale APK code alive.
if('serviceWorker' in navigator && import.meta.env?.PROD && !demo && !Capacitor.isNativePlatform())navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(console.warn);
