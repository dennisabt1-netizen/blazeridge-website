(() => {
  'use strict';
  function denied(code) {
    return Object.assign(new Error(code==='LOGIN'?'Bitte melde dich erneut an.':'Kein Zugriff auf die Kundenverwaltung.'),{code});
  }
  async function owner() {
    const sb=await window.BlazeAuth.client();
    const session=await sb.auth.getSession();
    if (!session.data.session) throw denied('LOGIN');
    const {data,error}=await sb.rpc('br_ist_inhaber');
    if (error || data!==true) throw denied('DENIED');
    return sb;
  }
  const fields='id,created_at,updated_at,betrieb,ort,name,email,nachricht,branche,website,paket,status,notiz,wiedervorlage';
  window.BlazeCRM={
    async list(){
      const sb=await owner(), items=[];
      for(let start=0;;start+=250){
        const {data,error}=await sb.from('br_anfragen').select(fields).order('created_at',{ascending:false}).order('id').range(start,start+249);
        if(error)throw new Error('Die Anfragen konnten nicht geladen werden.');
        items.push(...data);
        if(data.length<250) return items;
      }
    },
    async update(id,updated_at,{status,notiz,wiedervorlage}){
      const sb=await owner();
      const {data,error}=await sb.from('br_anfragen').update({status,notiz,wiedervorlage:wiedervorlage||null})
        .eq('id',id).eq('updated_at',updated_at).select(fields).maybeSingle();
      if(error)throw new Error('Speichern fehlgeschlagen. Prüfe die Eingaben und deine Verbindung.');
      if(!data)throw new Error('Die Anfrage wurde zwischenzeitlich geändert. Bitte lade sie neu.');
      return data;
    },
    async logout(){
      const sb=await window.BlazeAuth.client();
      const {error}=await sb.auth.signOut({scope:'local'});
      if(error)throw new Error('Abmeldung fehlgeschlagen. Bitte erneut versuchen.');
    }
  };
})();
