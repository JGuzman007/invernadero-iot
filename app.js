const $ = id => document.getElementById(id);
const T_ESTADO = CONFIG.baseTopic + 'estado', T_ONLINE = CONFIG.baseTopic + 'online';
let ultimoDato = 0, equipoOnline = null, brokerOk = false;
const fmt = (v, d = 0) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v))) ? '--' : Number(v).toFixed(d);
const luzTxt = v => v === null || v === undefined || v === '' ? '--' : (Number(v) === 1 ? 'Claro' : Number(v) === 0 ? 'Oscuro' : '--');
const onoff = v => Number(v) === 1 ? 'ENCENDIDA' : 'APAGADA';
const fechaLocal = s => s ? new Date(s).toLocaleString('es-CO') : '--';
function pill(el, text, ok) { el.textContent = text; el.className = 'pill ' + (ok ? 'ok' : 'bad'); }
function aviso(t) { $('msg').textContent = t; }

function pintarEstadoConexion() {
  pill($('broker'), brokerOk ? 'Broker: conectado' : 'Broker: sin conexión', brokerOk);
  const reciente = Date.now() - ultimoDato < CONFIG.liveStaleMs;
  const ok = brokerOk && equipoOnline !== false && reciente;
  pill($('equipo'), ok ? 'Equipo: en línea' : (ultimoDato ? 'Equipo: sin datos recientes' : 'Equipo: esperando…'), ok);
  document.querySelectorAll('button[data-cmd],#btn-temp,#btn-suelo').forEach(b => b.disabled = !brokerOk);
}

function pintarEstado(d) {
  $('suelo').textContent = fmt(d.suelo);
  $('temperatura').textContent = fmt(d.temp, 1);
  $('luz').textContent = luzTxt(d.luz);
  $('aire').textContent = fmt(d.aire, 1);
  $('modo').textContent = d.modo || '--';
  $('s-bomba').textContent = onoff(d.bomba);
  $('s-vent').textContent = onoff(d.vent);
  $('s-luz').textContent = onoff(d.luz_rele);
  $('cur-temp').textContent = fmt(d.set_temp, 1);
  $('cur-suelo').textContent = fmt(d.set_suelo);
}

const client = mqtt.connect(CONFIG.mqttUrl, { clientId: 'web-' + Math.random().toString(16).slice(2, 10), reconnectPeriod: 3000, clean: true });
client.on('connect', () => { brokerOk = true; client.subscribe([T_ESTADO, T_ONLINE], { qos: 1 }); pintarEstadoConexion(); });
client.on('close', () => { brokerOk = false; pintarEstadoConexion(); });
client.on('error', e => aviso('Error MQTT: ' + e.message));
client.on('message', (topic, payload) => {
  const txt = payload.toString();
  if (topic === T_ONLINE) { equipoOnline = txt === '1'; pintarEstadoConexion(); return; }
  if (topic === T_ESTADO) {
    try { pintarEstado(JSON.parse(txt)); ultimoDato = Date.now(); pintarEstadoConexion(); }
    catch (e) { aviso('Mensaje de estado inválido'); }
  }
});
setInterval(pintarEstadoConexion, 1000);

function enviar(nombre, valor) {
  if (!client.connected) return aviso('Sin conexión con el broker');
  client.publish(CONFIG.baseTopic + 'cmd/' + nombre, String(valor), { qos: 1 }, err => aviso(err ? 'No se pudo enviar el comando' : `Comando enviado: ${nombre} = ${valor}`));
}
document.querySelectorAll('button[data-cmd]').forEach(b => b.addEventListener('click', () => enviar(b.dataset.cmd, b.dataset.val)));
$('btn-temp').addEventListener('click', () => {
  const v = Number($('in-temp').value);
  if (!Number.isFinite(v) || $('in-temp').value === '' || v < 5 || v > 50) return aviso('Temperatura: use un valor entre 5 y 50 °C');
  enviar('set_temp', v);
});
$('btn-suelo').addEventListener('click', () => {
  const v = Number($('in-suelo').value);
  if (!Number.isInteger(v) || $('in-suelo').value === '' || v < 0 || v > 100) return aviso('Suelo: use un entero entre 0 y 100 %');
  enviar('set_suelo', v);
});

async function historial() {
  if (!Number.isInteger(CONFIG.channelId) || CONFIG.channelId <= 0) { $('fecha').textContent = 'Configura channelId en config.js'; return; }
  try {
    const r = await fetch(`https://api.thingspeak.com/channels/${CONFIG.channelId}/feeds.json?results=12`, { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const feeds = ((await r.json()).feeds || []).filter(f => f && f.created_at);
    if (!feeds.length) throw new Error('canal sin mediciones');
    $('fecha').textContent = 'Último registro: ' + fechaLocal(feeds[feeds.length - 1].created_at);
    $('historial').replaceChildren(...feeds.slice().reverse().map(f => {
      const tr = document.createElement('tr');
      [fechaLocal(f.created_at), fmt(f.field1), fmt(f.field2, 1), luzTxt(f.field3), fmt(f.field4, 1)].forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); });
      return tr;
    }));
  } catch (e) { $('fecha').textContent = 'Historial no disponible: ' + e.message; }
}
historial(); setInterval(historial, CONFIG.historyRefreshMs);
pintarEstadoConexion();
