(() => {
  const link=document.getElementById('sales-access');
  if(!link||!window.BlazeAuth)return;
  window.BlazeAuth.client().then(sb=>{
    let revision=0;
    sb.auth.onAuthStateChange((_event, session)=>{
      const now=++revision;
      link.hidden=true;
      if(session?.user) setTimeout(async()=>{
        try {
          const {data,error}=await sb.rpc('br_ist_inhaber');
          if(now===revision && data===true && !error) link.hidden=false;
        }catch{}
      },0);
    });
  }).catch(()=>{});
})();
