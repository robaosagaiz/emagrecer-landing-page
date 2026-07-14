import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { updateMeasurementConsent } from '../lib/analytics';

const STORAGE_KEY = 'chamon_consent_v1';

function hasNoSavedPreference() {
  try {
    return !window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return true;
  }
}

export default function CookieConsent() {
  const [visible, setVisible] = useState(hasNoSavedPreference);

  function choose(measurement) {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ measurement, updated_at: new Date().toISOString() }),
      );
    } catch {
      // A preferência ainda é aplicada para a sessão atual.
    }
    updateMeasurementConsent(measurement);
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <aside className="consent" aria-label="Preferências de privacidade">
      <div className="consent__icon" aria-hidden="true"><ShieldCheck size={20} /></div>
      <div className="consent__copy">
        <strong>Privacidade sem letras miúdas.</strong>
        <p>
          Usamos medição para entender o desempenho da página e dos anúncios. Dados de saúde
          e o conteúdo da conversa com a Lola nunca são enviados às plataformas de publicidade.
        </p>
      </div>
      <div className="consent__actions">
        <button className="button button--ghost button--small" onClick={() => choose(false)}>
          Somente necessários
        </button>
        <button className="button button--primary button--small" onClick={() => choose(true)}>
          Aceitar medição
        </button>
      </div>
    </aside>
  );
}
