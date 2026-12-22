import { alerts, alertsOn, disableAlerts, enableAlerts, isInstalled, isIOS, isSupported, renewAlerts, setLead, testAlert } from '../alerts.js';
import { config } from '../sync.js';
import { $, onAction } from './dom.js';
import { chips } from './pickers.js';
import { closeSheet, openSheet } from './sheet.js';

const LEADS = [5, 10, 15, 30, 60].map(m => [m, `${m} min`]);
const CHECK_DELAY = 3000;

/** O que impede de ativar neste aparelho, ou null. */
const blocker = () => {
  if (!config()) return 'Conecte primeiro a sincronização (o botão da nuvem). É por ela que os avisos ficam sabendo das suas atividades.';
  if (isIOS && !isInstalled) return 'No iPhone, os avisos só funcionam com o app instalado. No Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início", e abra o app pelo ícone.';
  if (!isSupported) return 'Este navegador não recebe avisos.';
  if (Notification.permission === 'denied') return 'Os avisos estão bloqueados para este app. Libere em Ajustes, Notificações, Rotina, e volte aqui.';
  return null;
};
const say = text => { $('alMsg').textContent = text; };
const draw = () => {
  const on = alertsOn(), blocked = blocker();
  $('alInfo').textContent = blocked || (on
    ? `Ativado neste aparelho. Você recebe um aviso ${alerts.lead} min antes de cada atividade com horário. Às vezes ele chega alguns minutos atrasado.`
    : 'Receba um aviso no celular antes de cada atividade com horário, mesmo com o app fechado.');
  $('alLead').innerHTML = chips('lead', LEADS, m => m === alerts.lead);
  $('alOn').hidden = on || !!blocked;
  $('alOn').disabled = false;
  $('alTest').hidden = $('alOff').hidden = !on;
  $('alertsDot').className = `sd${on ? ' on' : ''}`;
};

const chooseLead = async lead => {
  const saving = setLead(+lead);
  draw();
  if (!alertsOn()) return;
  say('Salvando…');
  try { await saving; say('Salvo.'); } catch { say('Não consegui salvar. Tente de novo.'); }
};
const enable = async e => {
  e.preventDefault();
  if (alertsOn()) { closeSheet('alertsDlg'); return; }
  $('alOn').disabled = true;
  say('Ativando…');
  try {
    if (await Notification.requestPermission() !== 'granted') { draw(); say('Sem permissão para avisos. Libere em Ajustes, Notificações, Rotina.'); return; }
    await enableAlerts();
    draw();
    say('Pronto! Os avisos estão ativados.');
  } catch (error) {
    say(error?.status === 401 ? 'O GitHub recusou a chave da sincronização.' : 'Não consegui ativar. Confira a internet e tente de novo.');
    $('alOn').disabled = false;
  }
};

export const setUpAlerts = () => {
  $('btnAlerts').onclick = () => { say(''); draw(); openSheet('alertsDlg'); };
  onAction($('alLead'), { lead: chooseLead });
  $('alForm').addEventListener('submit', enable);
  $('alTest').onclick = () => testAlert().then(() => say('Aviso de teste enviado.'), () => say('Não consegui mostrar o aviso.'));
  $('alOff').onclick = async () => { say('Desativando…'); await disableAlerts(); draw(); say('Avisos desativados neste aparelho.'); };
  draw();
  setTimeout(renewAlerts, CHECK_DELAY);
};
