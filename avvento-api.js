(() => {
  const url = 'https://nchtaewykddmnjolcebs.supabase.co/functions/v1/avvento-2026';
  const prizes = ['Un dolce in omaggio','Due caffè offerti','Un calice di vino in omaggio (solo maggiorenni)',
    '3 € di sconto','5% di sconto, fino a 5 €','5 € di sconto',
    "Un amaro e un caffè in omaggio (amaro solo maggiorenni)",
    "Due bibite in lattina in omaggio",
    "Mezzo litro di vino della casa e un caffè in omaggio (vino solo maggiorenni)",
    "10% di sconto, fino a 7 €",
    "6 € di sconto",
    "Un amaro e una bibita in omaggio (amaro solo maggiorenni)",
    "Un dolce e un caffè in omaggio",
    "Mezzo litro di vino della casa in omaggio (solo maggiorenni)",
    "Due amari in omaggio (solo maggiorenni)"];
  const messages = {
    jolly_closed:'Il cassetto Jolly è terminato. Dal 1° dicembre si apre il calendario ufficiale.',
    inactive:'La promozione Avvento al momento non è disponibile.',
    rate_limited:'Troppe richieste. Riprova più tardi.',
    not_found:'Codice Avvento non trovato. Usa il collegamento «Prenota» dal calendario dopo la verifica WhatsApp.',
    used:'Il codice Avvento è già stato utilizzato.',
    reserved:'Il codice Avvento è già associato a una richiesta.',
    void:'Il codice Avvento è stato annullato.',
    expired:'È trascorsa la mezzanotte del giorno di emissione del premio.',
    date:'La cena deve essere entro il settimo giorno successivo all’emissione.',
    service:'Il codice non è valido per questa data o fascia di cena.',
    subtotal:'Per usare il premio il conto prima dello sconto deve essere di almeno 50 €.',
    incompatible:'Il premio non è cumulabile con altre promozioni o menù in offerta.',
    booking_unconfirmed:'La richiesta di cena deve risultare confermata e la data ancora valida.',
    review_required:'Prima verifica il premio. Registralo come utilizzato il giorno della cena con il conto finale di almeno 50 €.',
    not_authorized:'Accedi alla console con l’account del titolare.',
    offline:'Il servizio Avvento non è raggiungibile. Riprova tra poco.'
  };
  async function request(action, fields = {}, authorization) {
    const headers = {'Content-Type':'application/json'};
    if (authorization) headers.Authorization = 'Bearer ' + authorization;
    try {
      const response = await fetch(url,{method:'POST',redirect:'error',cache:'no-store',
        signal:AbortSignal.timeout(9000),headers,body:JSON.stringify({action,...fields})});
      return await response.json();
    } catch {
      return {ok:false,reason:'offline'};
    }
  }
  const tokenKey = 'cc-avvento-2026-session';
  const browserKey = 'cc-avvento-2026-browser';
  const tokenPattern = /^[a-f0-9]{48}$/;
  let browserTicket = '';
  function browserToken(create = false) {
    if (browserTicket) return browserTicket;
    for (const storage of ['localStorage','sessionStorage']) {
      try {
        const value = window[storage].getItem(browserKey);
        if (tokenPattern.test(value || '')) return browserTicket = value;
      } catch {}
    }
    if (!create) return '';
    browserTicket = Array.from(crypto.getRandomValues(new Uint8Array(24)), n => n.toString(16).padStart(2,'0')).join('');
    for (const storage of ['localStorage','sessionStorage']) {
      try { window[storage].setItem(browserKey,browserTicket); break; } catch {}
    }
    return browserTicket;
  }
  function token(value) {
    try {
      if (value) sessionStorage.setItem(tokenKey,value);
      return sessionStorage.getItem(tokenKey)||'';
    } catch { return ''; }
  }
  function jollyToken(code, value) {
    try {
      const key='cc-avvento-2026-jolly:'+code;
      if(value) sessionStorage.setItem(key,value);
      return sessionStorage.getItem(key)||'';
    } catch { return ''; }
  }
  const prizeName=number=>number===0?'Jolly di prova · nessuno sconto':prizes[number-1];
  window.CCAvvento = Object.freeze({request,token,browserToken,jollyToken,prizes,prizeName,message: reason => messages[reason] || messages.offline});
})();
