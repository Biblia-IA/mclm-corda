// Configuração do "Trance a corda". Telão e celulares leem daqui.
window.TRANCE = {
  // canal de mensagens (ntfy.sh, grátis, sem conta). Trocar o nome zera tudo.
  topico: 'mclm-2abcc9673d97',
  // endereço público das páginas do celular (com / no fim). Vazio = usa o endereço de onde o telão foi aberto (teste em casa).
  site: 'https://biblia-ia.github.io/mclm-corda/',
  // quantas pessoas segurando ao mesmo tempo pra corda trançar no ritmo cheio
  meta: 5,
  opcoes: [
    { k: 'oracao', nome: 'Oração', corda: 0 },
    { k: 'jejum', nome: 'Jejum', corda: 0 },
    { k: 'palavra', nome: 'Palavra', corda: 0 },
    { k: 'perseveranca', nome: 'Perseverança', corda: 1 },
    { k: 'fe', nome: 'Fé', corda: 2 }
  ]
};
window.trMandar = function (obj) {
  // pedido "simples" (sem cabeçalho extra) pra não depender de pré-checagem do navegador
  return fetch('https://ntfy.sh/' + TRANCE.topico + '?cache=no&firebase=no', { method: 'POST', body: JSON.stringify(obj), keepalive: true }).catch(function () {});
};
