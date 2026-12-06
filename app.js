const $ = id => document.getElementById(id);
const fmt = (value, decimals=0) => value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? '--' : Number(value).toFixed(decimals);
const estadoLuz = value => value === null || value === undefined || value === '' ? '--' : Number(value) === 1 ? 'Claro' : Number(value) === 0 ? 'Oscuro' : '--';
const fechaLocal = s => s ? new Date(s).toLocaleString('es-CO') : '--';
async function actualizar() {
  if (!Number.isInteger(CONFIG.channelId) || CONFIG.channelId <= 0) { $('conexion').textContent='Configura Channel ID'; $('conexion').className='pill bad'; return; }
  try {
    const url = `https://api.thingspeak.com/channels/${CONFIG.channelId}/feeds.json?results=12`;
    const res = await fetch(url, {cache:'no-store'});
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const feeds = (data.feeds || []).filter(f=>f && f.created_at);
    if (!feeds.length) throw new Error('Canal sin mediciones');
    const last = feeds[feeds.length-1];
    $('suelo').textContent=fmt(last.field1);
    $('temperatura').textContent=fmt(last.field2,1);
    $('luz').textContent=estadoLuz(last.field3);
    $('aire').textContent=fmt(last.field4,1);
    $('fecha').textContent=`Última medición: ${fechaLocal(last.created_at)}`;
    const age = Date.now()-new Date(last.created_at).getTime();
    const stale = !Number.isFinite(age) || age > CONFIG.staleMs;
    $('conexion').textContent=stale?'Datos desactualizados':'Datos recientes';
    $('conexion').className='pill '+(stale?'bad':'ok');
    $('historial').replaceChildren(...feeds.slice().reverse().map(f=>{
      const tr=document.createElement('tr');
      [fechaLocal(f.created_at),fmt(f.field1),fmt(f.field2,1),estadoLuz(f.field3),fmt(f.field4,1)].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.appendChild(td)});
      return tr;
    }));
  } catch(e) {
    $('conexion').textContent='Sin conexión / revisar canal'; $('conexion').className='pill bad';
    $('fecha').textContent='Error: '+e.message;
  }
}
actualizar();setInterval(actualizar,CONFIG.refreshMs);
