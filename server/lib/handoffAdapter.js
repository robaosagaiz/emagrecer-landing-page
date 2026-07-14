export function createHandoffAdapter({ mode = 'sandbox' }) {
  if (mode !== 'sandbox') {
    throw new Error('Sprint A only supports LOLA_HANDOFF_ADAPTER=sandbox');
  }
  return {
    mode,
    async notify(event) {
      // O Sprint A não possui transporte externo. O evento contém apenas metadados sanitizados.
      return { accepted: Boolean(event?.code), destination: 'ephemeral_preview_audit' };
    },
  };
}
