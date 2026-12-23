// Confere as atividades da Marina e manda o aviso (Web Push) antes do horário.
// Roda no GitHub Actions a cada 5 minutos (.github/workflows/avisos.yml).
// Lê do repositório privado de dados: dados.json (tarefas), push.json (aparelhos
// inscritos e antecedência), vapid.json (chaves do push) e grava push-estado.json
// (avisos já enviados, para não repetir).
import webpush from 'web-push';

const TOKEN = process.env.DATA_TOKEN;
const REPO = process.env.DATA_REPO || 'GuiMartinsEsp/Rotina_Marina_data';
const TZ = process.env.TZ_ROTINA || 'America/Sao_Paulo';
const APP_URL = process.env.APP_URL || 'https://guimartinsesp.github.io/Rotina_Marina/';
const NOW = process.env.AGORA ? Date.parse(process.env.AGORA) : Date.now();
const DRY = process.env.DRY_RUN === '1';

if (!TOKEN) {
  console.log('::notice::Falta o secret DATA_TOKEN. Os avisos ficam desligados até ele ser criado.');
  process.exit(0);
}

const api = `https://api.github.com/repos/${REPO}/contents/`;
const head = { Authorization: `Bearer ${TOKEN}`, 'X-GitHub-Api-Version': '2022-11-28', Accept: 'application/vnd.github+json' };

async function ler(nome) {
  const r = await fetch(api + nome, { headers: head });
  if (r.status === 404) return { sha: null, data: null };
  if (!r.ok) throw new Error(`GitHub ${r.status} ao ler ${nome}: ${await r.text()}`);
  const j = await r.json();
  let txt = j.content ? Buffer.from(j.content, 'base64').toString('utf8') : '';
  if (!txt) {
    const r2 = await fetch(api + nome, { headers: { ...head, Accept: 'application/vnd.github.raw+json' } });
    txt = await r2.text();
  }
  return { sha: j.sha, data: JSON.parse(txt) };
}

async function gravar(nome, data, sha, msg) {
  if (DRY) { console.log(`[teste] gravaria ${nome}`); return; }
  const body = { message: msg, content: Buffer.from(JSON.stringify(data, null, 1)).toString('base64') };
  if (sha) body.sha = sha;
  const r = await fetch(api + nome, { method: 'PUT', headers: { ...head, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`GitHub ${r.status} ao gravar ${nome}: ${await r.text()}`);
}

// horário local (fuso da Marina) -> instante UTC
function offsetMin(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return (Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(ms / 60000) * 60000) / 60000;
}
function instante(dia, min) {
  const [y, m, d] = dia.split('-').map(Number);
  const g = Date.UTC(y, m - 1, d, 0, min);
  let t = g - offsetMin(g) * 60000;
  t = g - offsetMin(t) * 60000; // segunda passada acerta a virada de horário de verão
  return t;
}
const diaLocal = ms => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(ms));
const hm = min => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

const [dados, push, vapid, estado] = await Promise.all(['dados.json', 'push.json', 'vapid.json', 'push-estado.json'].map(ler));
const subs = push.data?.subs || [];
if (!subs.length) { console.log('Nenhum aparelho com avisos ativados.'); process.exit(0); }
if (!vapid.data?.privateKey) throw new Error('vapid.json não encontrado no repositório de dados.');
webpush.setVapidDetails(APP_URL.replace(/\/$/, ''), vapid.data.publicKey, vapid.data.privateKey);

const lead = Number.isFinite(+push.data.lead) ? +push.data.lead : 15;
const enviados = estado.data?.enviados || {};
const hoje = diaLocal(NOW), ontem = diaLocal(NOW - 864e5), amanha = diaLocal(NOW + 864e5);

const pendentes = [];
if (process.env.TESTE === 'true') {
  pendentes.push({ chave: null, payload: { title: 'Teste dos avisos', body: 'Se você está vendo isto, os avisos da Rotina funcionam.', tag: 'teste', url: APP_URL } });
}
// atividades de dia inteiro: um aviso na hora de acordar
const acordar = Number.isFinite(+dados.data?.anchors?.wake) ? +dados.data.anchors.wake : 420;
for (const t of dados.data?.tasks || []) {
  if (!t || t.done || !t.day || t.notify === false) continue;
  if (t.day !== hoje && t.day !== amanha && t.day !== ontem) continue;
  if (t.allDay) {
    const chave = `${t.id}|${t.day}|dia`;
    const ini = instante(t.day, acordar);
    if (enviados[chave] || NOW < ini - 2 * 60000 || NOW > ini + 4 * 3600000) continue;
    pendentes.push({ chave, payload: { title: t.title || 'Atividade', body: 'Hoje, o dia todo', tag: chave, url: APP_URL } });
    continue;
  }
  if (typeof t.start !== 'number') continue;
  const chave = `${t.id}|${t.day}|${t.start}`;
  if (enviados[chave]) continue;
  const ini = instante(t.day, t.start);
  const aviso = ini - lead * 60000;
  // Manda a partir de 2 min antes da hora do aviso (o agendador roda a cada 5 min
  // e às vezes atrasa) e até 10 min depois do início, para não perder nenhuma.
  if (NOW < aviso - 2 * 60000 || NOW > ini + 10 * 60000) continue;
  const falta = Math.round((ini - NOW) / 60000);
  const body = falta > 0 ? `Começa às ${hm(t.start)} (em ${falta} min)` : falta === 0 ? `Começa agora, ${hm(t.start)}` : `Começou às ${hm(t.start)}`;
  pendentes.push({ chave, payload: { title: t.title || 'Atividade', body, tag: chave, url: APP_URL } });
}

if (!pendentes.length) { console.log(`Nada para avisar agora (${subs.length} aparelho(s), ${lead} min antes).`); process.exit(0); }

const mortos = new Set();
let mudou = false;
for (const p of pendentes) {
  let ok = 0;
  for (const s of subs) {
    if (mortos.has(s.endpoint)) continue;
    if (DRY) { console.log(`[teste] avisaria "${p.payload.title}": ${p.payload.body}`); ok++; continue; }
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(p.payload), { TTL: 1800, urgency: 'high' });
      ok++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) mortos.add(s.endpoint);
      console.log(`Falha ao enviar para ${s.device || 'aparelho'}: ${e.statusCode || ''} ${e.body || e.message}`);
    }
  }
  if (p.chave && (ok || mortos.size === subs.length)) { enviados[p.chave] = NOW; mudou = true; }
  console.log(`Aviso "${p.payload.title}" (${p.payload.body}) enviado para ${ok} aparelho(s).`);
}

// limpa registros antigos
for (const k of Object.keys(enviados)) if (k.split('|')[1] < ontem) { delete enviados[k]; mudou = true; }
if (mudou) await gravar('push-estado.json', { enviados }, estado.sha, 'Avisos enviados');

if (mortos.size) {
  const atual = await ler('push.json');
  const resto = (atual.data?.subs || []).filter(s => !mortos.has(s.endpoint));
  await gravar('push.json', { ...atual.data, subs: resto }, atual.sha, 'Remove aparelho sem avisos');
  console.log(`Removi ${mortos.size} aparelho(s) que não aceitam mais avisos.`);
}
