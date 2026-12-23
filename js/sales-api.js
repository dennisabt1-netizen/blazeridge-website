(() => {
  'use strict';
  const base='https://ubykffpdqvlhuijofmcu.supabase.co/functions/v1/br-sales';
  const messages = {
    400: 'Bitte prüfe deine Eingaben.',
    422: 'Die öffentliche Startseite ließ sich über HTTPS nicht auswerten. Prüfe die Domain oder nutze die Selbstprüfung.',
    429: 'Zu viele Versuche in kurzer Zeit. Bitte versuche es in zehn Minuten erneut.'
  };
  async function send(action, data) {
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(), 17800);
    try {
      const r=await fetch(base,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
        credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,body:JSON.stringify({action,data})});
      if(!r.ok) throw Object.assign(new Error(),{status:r.status});
      const result=await r.json();
      if(result.ok!==true)throw new Error();
      return result;
    } catch (e) {
      throw new Error(messages[e.status] || (action==='request'
        ? 'Der Eingang ist noch nicht bestätigt. Versuche es mit denselben Angaben erneut oder nutze die E-Mail-Vorlage.'
        : 'Die automatische Prüfung ist gerade nicht erreichbar. Probiere es später erneut oder nutze die Selbstprüfung.'));
    } finally {clearTimeout(timer);}
  }
  window.BlazeSales={request:data=>send('request',data),check:host=>send('check',{host})};
})();
