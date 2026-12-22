// Avisos no celular (Web Push): guarda a inscrição deste aparelho em push.json, no repositório de dados.
// Quem manda o aviso é .github/avisos/enviar.mjs.
import { readFile, writeFile } from './github-file.js';
import { readLocal, writeLocal } from './store.js';
import { config } from './sync.js';

const KEY = 'marina.push';
const FILE = 'push.json';
const PUBLIC_KEY = 'BAXCrBlMXdPZQvMeh-fGbvja2c7CsDCEX4l65rdl58xqTwp6ODRrMIa92iVqkg9UG2Z2Q8gxyVFXip_cpRehEnM';

/** { lead: minutos antes, endpoint: só quando ativado neste aparelho } */
export const alerts = { lead: 15, ...readLocal(KEY, {}) };
export const alertsOn = () => !!alerts.endpoint;
const store = () => { if (alerts.endpoint) writeLocal(KEY, alerts); else localStorage.removeItem(KEY); };

export const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isInstalled = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isSupported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const deviceName = () => {
  const ua = navigator.userAgent;
  const name = /iPhone/.test(ua) ? 'iPhone' : isIOS ? 'iPad' : ['Android', 'Mac', 'Windows'].find(x => ua.includes(x)) || 'Aparelho';
  return `${name} · ${new Date().toLocaleDateString('pt-BR')}`;
};
const keyBytes = () => Uint8Array.from(atob((PUBLIC_KEY + '='.repeat((4 - (PUBLIC_KEY.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

/** Lê, muda e grava; se outro aparelho gravou no meio, repete. */
const updateFile = async change => {
  for (let i = 0; i < 3; i++) {
    const { sha, data } = await readFile(config(), FILE);
    const result = await writeFile(config(), change(data || { lead: 15, subs: [] }), sha, FILE);
    if (!result.conflict) return;
  }
  throw new Error('conflito');
};
const without = (file, ...endpoints) => (file.subs || []).filter(x => !endpoints.includes(x.endpoint));

const subscribe = async () => {
  const { pushManager } = await navigator.serviceWorker.ready;
  return await pushManager.getSubscription() || pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes() });
};
const register = async subscription => {
  const { endpoint, keys } = subscription.toJSON();
  await updateFile(file => ({ ...file, lead: alerts.lead, subs: [...without(file, endpoint, alerts.endpoint), { endpoint, keys, device: deviceName(), addedAt: Date.now() }] }));
  alerts.endpoint = endpoint;
  store();
};

export const enableAlerts = async () => register(await subscribe());
export const disableAlerts = async () => {
  const { endpoint } = alerts;
  try { await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe(); } catch { /* já não existia */ }
  try { if (config()) await updateFile(file => ({ ...file, subs: without(file, endpoint) })); } catch { /* o enviador remove quando falhar */ }
  delete alerts.endpoint;
  store();
};
export const setLead = async lead => {
  alerts.lead = lead;
  store();
  if (alertsOn() && config()) await updateFile(file => ({ ...file, lead }));
};
export const testAlert = async () => (await navigator.serviceWorker.ready)
  .showNotification('Teste da Rotina', { body: 'Os avisos aparecem assim neste aparelho.', icon: 'icons/icon-192.png', tag: 'teste' });

/** O iPhone às vezes renova a inscrição sozinho: confere ao abrir o app. */
export const renewAlerts = async () => {
  if (!alertsOn() || !config() || !isSupported || Notification.permission !== 'granted') return;
  try {
    const subscription = await subscribe();
    if (subscription.endpoint !== alerts.endpoint) await register(subscription);
  } catch (error) { console.warn('avisos', error); }
};
