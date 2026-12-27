'use strict';

const battute = (() => {
 const premi = [0,100,200,300,500,1000,2000,4000,8000,16000,32000,64000,125000,250000,500000,1000000];
 const importo = n => {
  const valore = String(premi[n]);
  return (valore.length<5?valore:valore.replace(/\B(?=(\d{3})+(?!\d))/g,'.'))+' €';
 };
 const parte = (text,style='normal',pause=110) => ({text,style,pause});
 const lettera = (n,telefono=false) => parte(['A','Bi','Ci','Di'][n]+'.',telefono?'phone':'letter',65);
 const risposta = (text,telefono=false) => parte(text+'.',telefono?'phone':'options',150);
 const introduzioni = ['Pronto?','Allora, vediamo…','Aspetta, fammi pensare.'];
 const suggerimenti = ['Non ci metterei la mano sul fuoco, ma provo con la','Mi viene in mente la','Sono un po’ in dubbio. Direi la'];
 const domanda = (n,prima) => parte(n===1?'Benvenuti al Milionario! Cominciamo con '+importo(1)+'!':
  n===15?'Ci siamo. La domanda da un milione di euro!':(prima?'Si sale! ':'Domanda '+n+'. ')+'Per '+importo(n)+'.','opening',220);
 const invito = mask => {
  const aiuti = ['il cinquanta e cinquanta','il pubblico','la telefonata'].filter((_,j)=>!(mask & (1<<j)));
  return parte(aiuti.length?'Qual è la tua scelta? Puoi rispondere, oppure usare '+aiuti.join(', o ')+'.':
   'Gli aiuti sono esauriti. Qual è la tua risposta?','invite');
 };
 const lettura = (n,q,ans,rimossi,mask,prima) => [
  domanda(n,prima),parte(q[1],'question',240),
  ...ans.flatMap((v,k)=>rimossi.includes(k)?[]:[lettera(k),risposta(v)]),invito(mask)
 ];
 const cinquanta = (ans,rimossi) => [
  parte('Restano','normal',55),
  ...ans.flatMap((a,k)=>rimossi.includes(k)?[]:[lettera(k),risposta(a)])
 ];
 const percentuale = n => parte(n+' per cento.','normal',130);
 const pubblico = voti => [parte('Voto simulato.'),...voti.flatMap((v,k)=>[lettera(k),percentuale(v)])];
 const telefono = (prefisso,q,pensiero,n,a) => [
  parte(prefisso,'phone',270),parte(q[4]+'.','phone',330),parte(pensiero,'phone',70),lettera(n,true),risposta(a,true)
 ];
 const esito = (corretta,vittoria) => parte(vittoria?'Straordinario! Hai vinto un milione di euro virtuali!':
  corretta?'Sì! È proprio la risposta esatta!':'Ahimè... non è la risposta giusta.',vittoria?'win':corretta?'correct':'wrong',250);
 const premio = (n,garantito,corretta) => parte('Premio virtuale '+importo(n)+(garantito?' garantiti!':'.'),corretta?'opening':'normal');
 const verdetto = (q,n,corretta,vittoria,punteggio,garantito) => [
  esito(corretta,vittoria),parte('La risposta corretta è la','explain',60),
  lettera(n),risposta(q[2][0]),parte(q[3],'explain',230),premio(punteggio,garantito,corretta)
 ];
 const conferma = (n,a) => [
  parte('La','choice',45),lettera(n),risposta(a),parte('Sei proprio sicuro?... È la tua risposta definitiva?','confirm',240)
 ];
 const ritiro = (n,chiuso) => parte(chiuso?'Ti ritiri con '+importo(n)+' virtuali.':'Vuoi ritirarti con '+importo(n)+' virtuali?');
 const chiave = p => p.style+'|'+p.text;

 function catalogo(domande) {
  const clips = new Map();
  const aggiungi = (parti,pacchetto=0) => {
   for(const p of parti) if(!clips.has(chiave(p))) clips.set(chiave(p),{...p,pacchetto});
  };
  aggiungi([parte('Puoi scegliere.'),parte('Voce attiva'),parte('Benvenuti al Milionario! Siete pronti a giocare?','opening')]);
  introduzioni.forEach(t=>aggiungi([parte(t,'phone')]));
  suggerimenti.forEach(t=>aggiungi([parte(t,'phone')]));
  for(let n=0;n<4;n++) aggiungi([lettera(n),lettera(n,true)]);
  for(let n=0;n<=100;n++) aggiungi([percentuale(n)]);
  for(let n=0;n<8;n++) aggiungi([invito(n)]);
  for(let n=1;n<=15;n++) {
   aggiungi([domanda(n,true),domanda(n,false),premio(n,n===5||n===10,true)]);
  }
  for(let n=0;n<15;n++) aggiungi([ritiro(n,false),ritiro(n,true)]);
  for(const n of [0,5,10]) aggiungi([premio(n,false,false)]);
  aggiungi([esito(true,true),esito(true,false),esito(false,false),...cinquanta([],[]),...pubblico([]),
   ...conferma(0,'').filter(p=>p.style!=='options'),parte('La risposta corretta è la','explain')]);
  for(const [index,q] of domande.entries()) {
   const livello = Math.floor(index/30)+1;
   aggiungi([parte(q[1],'question'),parte(q[3],'explain'),parte(q[4]+'.','phone'),
    ...q[2].flatMap(a=>[risposta(a),risposta(a,true)])],livello);
  }
  return [...clips.entries()].map(([key,{text,style,pacchetto}])=>({key,text,style,pacchetto}));
 }

 return {parte,lettura,cinquanta,pubblico,telefono,introduzioni,suggerimenti,verdetto,conferma,ritiro,chiave,catalogo};
})();
