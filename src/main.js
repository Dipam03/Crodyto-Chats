import './style.css';
import './redesign.css';
import './status-social.css';
import {createUI} from './ui.js';
const demo = new URLSearchParams(location.search).has('demo');
const mount=document.getElementById('app');
try {
  const {createService}=await import(demo?'./services/demo.js':'./services/firebase.js');
  const service=await createService();
  createUI(mount,service,{demo});
} catch(error) {
  console.error(error);
  mount.innerHTML='<main class="boot-error"><h1>Could not start Crodyto Chats</h1><p>Check your internet connection and Firebase configuration.</p><button onclick="location.reload()">Retry</button><p><a href="?demo=1">Preview the interface without Firebase</a></p></main>';
}
if('serviceWorker' in navigator && import.meta.env?.PROD && !demo)navigator.serviceWorker.register('./sw.js').catch(console.warn);
