const CONFIG = {
  channelId: 0,                                   // Channel ID numerico de ThingSpeak (historial)
  mqttUrl: "wss://broker.hivemq.com:8884/mqtt",   // broker publico por WebSocket seguro
  baseTopic: "invernadero/CAMBIAR_ESTE_CODIGO/",  // IDENTICO a BASE en el .ino (con la / final)
  liveStaleMs: 8000,                              // sin datos en vivo despues de 8 s
  historyRefreshMs: 20000
};
