const CONFIG = {
  channelId: 3611651,                                   // Channel ID numerico de ThingSpeak (historial)
  mqttUrl: "wss://broker.hivemq.com:8884/mqtt",   // broker publico por WebSocket seguro
  baseTopic: "invernadero/iot2026/",  // IDENTICO a BASE en el .ino (con la / final)
  liveStaleMs: 8000,                              // sin datos en vivo despues de 8 s
  historyRefreshMs: 20000
};
