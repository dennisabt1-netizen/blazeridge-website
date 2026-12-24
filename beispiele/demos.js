(() => {
 'use strict';
 const get=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 // Keep all results current, even when a visitor makes several quick selections.
 const pending = new WeakMap();
 function present(selector) {
  if (!document.documentElement.classList.contains('scenes-on') || !Element.prototype.animate) return;
  all(selector).forEach((el,i) => {
   pending.get(el)?.cancel();
   const effect = el.animate([
    {opacity:.48,translate:'0 9px'},
    {opacity:1,translate:'0 0'}
   ],{duration:380,delay:i*48,easing:'cubic-bezier(.17,.8,.25,1)',fill:'backwards'});
   pending.set(el,effect);
  });
 }
 function select(sel,fn){
  const buttons=all(sel+' button');
  buttons.forEach((b,index)=>b.addEventListener('click',()=>{
   buttons.forEach(el=>el.setAttribute('aria-pressed',String(b===el)));
   fn(index,b);
  }));
 }
 if(get('.examples')){
  const rows=all('.examples a'),windows=all('.showroom .window');
  function show(i){
   rows.forEach((a,j)=>a.setAttribute('aria-current',String(i===j)));
   windows.forEach((a,j)=>a.classList.toggle('active',i===j));
  }
  rows.forEach((a,i)=>['focus','mouseenter'].forEach(ev=>a.addEventListener(ev,()=>show(i))));
 }
 if(get('.services')){
  const times=[['Di · 10 Uhr','Mi · 14 Uhr','Fr · 16 Uhr'],['Di · 12 Uhr','Do · 15 Uhr','Sa · 9 Uhr'],['Mi · 9 Uhr','Do · 12 Uhr','Fr · 10 Uhr']];
  const report=()=>{
   const cut=get('.services [aria-pressed=true]'),when=get('.times [aria-pressed=true]');
   get('#slot').textContent=[cut.dataset.cut,when.textContent,cut.querySelector('b').textContent].join(' · ');
   present('#slot');
  };
  select('.services',i=>{
   all('.times button').forEach((a,n)=>{a.textContent=times[i][n];a.setAttribute('aria-pressed',String(n===0))});
   present('.times button');
   report();
  });
  select('.times',report);
 }
 if(get('#cabinet')){
  function draw(){
   const w=Number(get('#width').value),panels=Math.round(w/60),ww=w*2,plank=ww/panels,
    wood=get('.woods [aria-pressed=true]'),ink=wood.dataset.wood;
   get('#width').setAttribute('aria-valuetext',w+' Zentimeter');
   get('#cm').textContent=w+' cm';
   const label=wood.textContent+' · '+panels+' Fächer · '+w+' cm';
   get('#sizes').textContent=label;
   get('#zeichnung').textContent='Vorderansicht des Sideboards. '+label;
   let markup='<g transform="translate('+(348-w)+',42)"><rect width="'+ww+'" height="184" fill="#59351c"/>';
   for(let i=0;i<panels;i++){
    markup+='<g transform="translate('+(i*plank+2)+',3)"><rect width="'+(plank-4)+'" height="178" fill="'+ink+'"/>';
    for(let n=0;n<11;n++){
     const x=4+(plank-12)*n/10;
     markup+='<path d="M'+x+' 0q'+(5*Math.sin(n+i))+' 68 0 178" stroke="#632d16" opacity=".23" fill="none"/>';
    }
    markup+='<rect x="'+(plank-19)+'" y="52" width="5" height="61" rx="2" fill="#392f26"/></g>';
   }
   markup+='<rect x="14" y="184" width="'+(ww-28)+'" height="21" fill="#744728"/><path d="M0 224V246M0 235H'+ww+'M'+ww+' 224V246" stroke="#f1debb" stroke-width="2"/></g>';
   get('#cabinet').innerHTML=markup;
  }
  get('#width').addEventListener('input',draw);
  select('.woods',()=>{draw();present('#cabinet > g > g, #sizes')});draw();
 }
 if(get('#dishes')){
  const data=[
   [['Spaghetti al pomodoro','Kirschtomaten, Basilikum und Olivenöl','13,50',true],['Orzo al limone','Reisnudeln mit Zitrone, Zucchini und Minze','14,50',true],['Pollo alla salvia','Hähnchen mit Salbei und Rosmarinkartoffeln','16,00',false]],
   [['Crostini ai funghi','Geröstetes Landbrot, Kräuterseitlinge und Petersilie','8,50',true],['Ravioli di zucca','Kürbisfüllung, Salbeibutter und geröstete Haselnüsse','18,00',true],['Linguine al mare','Garnelen, Knoblauch, Zitrone und Chili','21,50',false],['Gelato alla crema','Milcheis mit Amarena-Kirschen','6,00',true]],
   [['Limonata','Hausgemachte Zitronenlimonade mit Minze · 0,3 l','4,50'],['Aranciata','Orangenlimonade mit Rosmarin · 0,3 l','4,50'],['Espresso','Frisch gemahlen · 1 Tasse','2,50']]
  ];
  let menu=0;const vegetarian=get('#vegetarisch');
  function draw(){
   get('#diet').hidden=menu===2;
   get('#dishes').innerHTML=data[menu].filter(a=>menu===2||!vegetarian.checked||a[3]).map(([head,desc,price])=>'<div><div><h3>'+head+'</h3><p>'+desc+'</p></div><b>'+price+' €</b></div>').join('');
  }
  function changeMenu(){draw();present('#dishes > div')}
  select('.courses',i=>{menu=i;changeMenu()});vegetarian.addEventListener('change',changeMenu);draw();
 }
 if(get('.faults')){
  const info=[
   ['01 / Bremse','Ein Schleifen bei jeder Umdrehung?','Wir prüfen, ob die Bremsscheibe gerade läuft und wie die Beläge sitzen. Sag uns bei der Abgabe, welches Rad schleift.','Bremscheck ab 25 €',75,42],
   ['02 / Bereifung','Schon wieder Luft verloren?','Wir schauen uns Reifen, Schlauch und Ventil an. Erzähl uns bei der Abgabe, ob die Luft auf einmal oder über Nacht entwichen ist.','Schlauchwechsel ab 18 €',88,86],
   ['03 / Schaltung','Die Kette springt beim Schalten?','Wir prüfen Kette und Ritzel und sehen nach, wie die Schaltung eingestellt ist. Sag uns, bei welchem Gang es passiert.','Schaltung einstellen ab 22 €',22.8,61]
  ];
  select('.faults',i=>{
   const row=info[i];
   ['where','fault','care','fee'].forEach((id,j)=>get('#'+id).textContent=row[j]);
   present('#where, #fault, #care, #fee');
   const p=get('#part');p.style.left=row[4]+'%';p.style.top=row[5]+'%';
   if(window.matchMedia('(max-width:770px)').matches) get('.frame').scrollIntoView({block:'start'});
  });
 }
 if(get('.days')){
  const bakes=[
   [['7 Uhr','Laugenbrezel','1,30'],['8 Uhr','Landbrot','5,40'],['10 Uhr','Zimtschnecke','2,90']],
   [['7 Uhr','Dinkelbrötchen','1,10'],['8 Uhr','Landbrot','5,40'],['11 Uhr','Apfeltasche','3,10']],
   [['7 Uhr','Kornweckle','1,20'],['9 Uhr','Walnussbrot','5,90'],['14 Uhr','Zwetschgenkuchen','3,50']],
   [['7 Uhr','Laugenbrezel','1,30'],['8 Uhr','Landbrot','5,40'],['15 Uhr','Olivenstange','3,60']],
   [['7 Uhr','Buttercroissant','2,20'],['8 Uhr','Landbrot','5,40'],['9 Uhr','Hefezopf','6,80'],['11 Uhr','Baguette','3,30']]
  ];
  function draw(i,b){
   get('#oven').innerHTML='<h3>'+b.getAttribute('aria-label')+'</h3>'+bakes[i].map(([time,item,price])=>'<p><b>'+time+'</b>'+item+'<span>'+price+' €</span></p>').join('');
  }
  select('.days',(i,b)=>{draw(i,b);present('#oven > *')});draw(0,get('.days button'));
 }
})();
