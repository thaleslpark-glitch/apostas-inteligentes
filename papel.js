/* Palpites no papel: registro em unidades fictícias, resultado e linha de fechamento. Usa $, esc, S, slip e demais peças do index.html. */
"use strict";
const Papel=(()=>{
  let lista=null, demoL=null;
  const real=()=>lista||(lista=store.get("v5_sim",[])), atual=()=>demo?(demoL||(demoL=inventar())):real();
  const salvar=()=>{if(!demo)store.set("v5_sim",real())};
  const num=(x,d=2)=>x.toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d});
  const sinal=(x,d=2)=>(x<0?"−":"+")+num(Math.abs(x),d), pc=x=>sinal(x*100,1)+"%";
  const abertas=()=>real().filter(b=>!b.resultado).flatMap(b=>b.pernas);
  /* Ligas com palpite na última hora antes do jogo: é quando a odd de fechamento se forma */
  const ligasDoFecho=()=>{const n=Date.now();return [...new Set(abertas().filter(l=>l.inicio>n&&l.inicio-n<=3600e3).map(l=>l.sport))]};
  const ligasPendentes=()=>[...new Set(abertas().filter(l=>l.res==null&&l.inicio<Date.now()-110*60e3).map(l=>l.sport))];
  const fraseClv=f=>`na média, a odd anotada pagava <b class="${f.m>=0?"pos":"neg"}">${pc(f.m)}</b> em relação à chance real do fechamento (${f.n} palpites${f.lo==null?"":`, faixa de ${pc(f.lo)} a ${pc(f.hi)}`}). ${f.lo>0?"É bom sinal, mas não garante lucro.":f.hi<0?"Você está pegando preço pior que o justo.":"A faixa cruza o zero: ainda pode ser sorte."}`;

  function anotar(){
    const it=[...slip.values()], odd=+$("sOddIn").value, valor=+$("stake").value;
    if(!it.length)return;
    if(!(odd>1)||!(valor>0))return toast("Preencha uma odd maior que 1 e as unidades.");
    if(it.some(b=>b.live||b.start<=Date.now()))return toast("Só dá para anotar antes de o jogo começar.");
    atual().unshift({n:Date.now().toString(36),criado:Date.now(),odd,p:it.reduce((a,b)=>a*b.prob,1),valor,resultado:null,
      pernas:it.map(b=>({id:b.id,sport:b.sport,league:b.league,home:b.home,away:b.away,tipo:b.type,lado:b.side,label:b.label,inicio:b.start,pFecho:b.prob,vistoEm:b.loadedAt||Date.now(),res:null}))});
    salvar(); slip.clear(); render(); renderSlip(); toast("Anotado na aba “No papel”. Abra o app na última hora antes do jogo para captar o fechamento.");
  }
  function fechar(f){let c=false;for(const l of abertas())c=f(l,l.id,l.tipo,l.lado,l.inicio)||c;if(c)salvar()}
  function resolver(placares){
    let n=0,m=false;
    for(const b of real()){ if(b.resultado)continue;
      for(const l of b.pernas){const s=placares.get(l.id);if(l.res==null&&s&&s.completed){l.final=`${s.h}–${s.a}`;l.res=Motor.ganhou(l.tipo,l.lado,s.h,s.a);m=true}}
      if(b.pernas.some(l=>l.res===false))b.resultado="loss"; else if(b.pernas.every(l=>l.res===true))b.resultado="win"; else continue;
      n++;
    }
    if(m)store.set("v5_sim",real()); return n;
  }
  /* A fonte só guarda placares de 3 dias: depois disso o palpite sai da conta em vez de virar acerto ou erro */
  function vencer(){for(const b of real())if(!b.resultado&&b.pernas.some(l=>l.res==null&&l.inicio<Date.now()-3*864e5))b.resultado="expired";store.set("v5_sim",real())}

  function desenhar(){
    const L=atual(), r=Motor.resumo(L), f=r.roiFaixa, fl=demo?[]:ligasDoFecho();
    const oddM=L.length?L.reduce((a,b)=>a+b.odd,0)/L.length:2, falta=Math.ceil(Motor.apostasNecessarias(.05,oddM)/100)*100;
    const veredito=r.fim<2?"Para começar, toque em + num jogo, confira a odd e use “Anotar no papel”. Nada aqui envolve dinheiro.":
      (r.fim<100?`Com ${r.fim} palpites ainda é cedo para qualquer conclusão: nesse tamanho, a sorte manda.`:f.lo>0?"O resultado está acima do que a sorte explicaria sozinha.":f.hi<0?"O resultado está abaixo do que o azar explicaria sozinho: o método está perdendo.":`Ainda não dá para separar sorte de acerto: com ${r.fim} palpites, o retorno verdadeiro pode estar entre ${pc(f.lo)} e ${pc(f.hi)}.`)
      +` Para provar uma vantagem de 5% nessa faixa de odd, seriam precisos cerca de ${falta.toLocaleString("pt-BR")} palpites.`;
    $("list").innerHTML=`${demo?'<div class="warn">Demonstração: palpites inventados.</div>':""}
    <div class="panel"><div class="summary" style="margin:0">
      <div class="kpi"><b>${r.fim}<small style="font-size:15px;color:var(--mut)"> de ${r.total}</small></b><span>palpites fechados</span></div>
      <div class="kpi"><b>${r.fim?Math.round(r.acertos/r.fim*100)+"%":"–"}</b><span>acerto${r.fim?` (esperado ${Math.round(r.esperado*100)}%)`:""}</span></div>
      <div class="kpi"><b class="${r.lucro<0?"neg":"pos"}">${r.fim?sinal(r.lucro,1):"–"}</b><span>saldo em unidades</span></div>
      <div class="kpi"><b class="${r.clv.m<0?"neg":"pos"}">${r.clv.n?pc(r.clv.m):"–"}</b><span>contra o fechamento</span></div></div>
      <p style="margin:12px 0 4px">${veredito}</p>${r.clv.n>1?`<p class="note" style="font-size:13.5px"><b>Contra o fechamento:</b> ${fraseClv(r.clv)}</p>`:""}
      <div class="row-btns"><button id="simCheck" class="pri">🔄 Conferir resultados</button>${fl.length?`<button id="simFecho">🎯 Captar fechamento (≈${fl.length*2} créditos)</button>`:""}<button id="simCsv"${L.length?"":" disabled"}>Baixar planilha</button></div></div>
    <div class="panel">${L.slice(0,100).map(linha).join("")||'<div style="color:var(--mut)">Nenhum palpite anotado ainda.</div>'}</div>`;
    $("simCheck").onclick=checkResults; $("simCsv").onclick=()=>planilha(L);
    if(fl.length)$("simFecho").onclick=async()=>{for(const sp of fl)try{await fetchLeague(sp)}catch(e){return toast(e.message==="BLOQUEADO"?"Sem conexão com a fonte.":e.message)}
      saveRaw();rebuild();fecharAvulsos(fl);toast("Fechamento captado.")};
    document.querySelectorAll(".simDel").forEach(x=>x.onclick=()=>{const i=L.findIndex(b=>b.n===x.dataset.n);if(i>=0)L.splice(i,1);salvar();render()});
  }
  /* Liga fora das marcadas não passa pela tela, então calcula a chance dela aqui */
  function fecharAvulsos(ligas){
    for(const sp of ligas)for(const ev of RAW.leagues[sp]?.events||[])analyze(ev,lgName(sp),sp);
    let c=false; for(const l of abertas()){const v=ligas.includes(l.sport)?RAW.leagues[l.sport]?.at:null,p=chanceDe(l.id,l.tipo,l.lado);
      if(v&&p!=null&&v<l.inicio&&v>l.vistoEm){l.pFecho=p;l.vistoEm=v;c=true}}
    if(c){salvar();render()}
  }
  function linha(b){
    const c=Motor.fecho(b.pernas), [cl,sim]={win:["pos","✓"],loss:["neg","✗"],expired:["","–"]}[b.resultado]||["","·"];
    return `<div class="hist-row"><span class="r ${cl}">${sim}</span>
      <span class="d">${b.pernas.map(l=>`${esc(l.home)} × ${esc(l.away)} <b>${esc(l.final||"")}</b><br><span style="color:var(--mut)">${esc(l.label)} · ${fmtTime(l.inicio)}</span>`).join("<br>")}</span>
      <span class="p" style="text-align:right">odd ${num(b.odd)} · ${num(b.valor,1)} un.<br>${c.p?`${c.final?"fechamento":"por ora"} ${pc(Motor.clv(b.odd,c.p))}`:"sem fechamento"}</span>
      ${b.resultado?"":`<button class="simDel" data-n="${esc(b.n)}" aria-label="Apagar palpite" style="padding:6px 10px">✕</button>`}</div>`;
  }
  function csv(L){
    const q=x=>`"${String(x??"").replace(/"/g,'""').replace(/^([=+@-])/,"'$1")}"`, n=x=>x==null?"":String(x).replace(".",",");
    return ["data;palpite;odd;chance;unidades;chance no fechamento;fechamento captado;resultado"].concat(L.map(b=>{const c=Motor.fecho(b.pernas);
      return [q(new Date(b.criado).toLocaleString("pt-BR")),q(b.pernas.map(l=>`${l.home} x ${l.away}: ${l.label}`).join(" + ")),n(b.odd),n(b.p),n(b.valor),n(c.p),c.final?"sim":"não",{win:"acerto",loss:"erro",expired:"sem placar"}[b.resultado]||"aberto"].join(";")})).join("\r\n");
  }
  function planilha(L){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+csv(L)],{type:"text/csv"}));a.download="palpites-no-papel.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)}
  function inventar(){
    demoHist=demoHist||makeDemoHist();
    return Object.values(demoHist).filter(h=>h.odd).slice(0,45).map((h,i)=>{const ab=i<3,ini=ab?Date.now()+(i+1)*3*3600e3:h.start;
      return {n:"d"+i,criado:ini-864e5,odd:+(1.01/h.prob).toFixed(2),p:h.prob,valor:1,resultado:ab?null:h.result,
        pernas:[{id:h.key,home:h.home,away:h.away,label:h.label,tipo:h.type,lado:h.side,league:"Demo",inicio:ini,pFecho:h.pFecho,vistoEm:ab?Date.now():ini-9e5,res:ab?null:h.result==="win",final:ab?null:h.final}]}});
  }
  const ESTUDO=`<div class="panel txt">
    <h2 style="margin-top:4px">Não existe aposta garantida</h2>
    <p>Existe preço: uma odd só é boa quando paga mais do que a chance real do resultado. Testamos essa ideia em 7.348 jogos de junho a outubro de 2026, comparando a melhor odd do mercado com a Pinnacle, a casa usada como referência de preço.</p>
    <div class="tbl-wrap"><table><tr><th>Regra testada no papel</th><th>Palpites</th><th>Acerto</th><th>Retorno</th><th>Faixa de 95%</th></tr>
      <tr><td>Palpitar em tudo, preço da Pinnacle</td><td>7.068</td><td>33%</td><td class="neg">−8,6%</td><td>−12,1% a −5,1%</td></tr>
      <tr><td>Só chance de 60% ou mais</td><td>492</td><td>71%</td><td class="neg">−2,0%</td><td>−7,6% a +3,7%</td></tr>
      <tr><td>Só preço bom (3% ou mais)</td><td>520</td><td>35%</td><td class="neg">−8,3%</td><td>−20,5% a +4,3%</td></tr></table></div>
    <p class="note">Período de teste: 21/09 a 27/10/2026, separado antes de ver o resultado. No período anterior, a regra do preço bom dava +9,2%, mas com preços que podiam já não existir. Na hora de provar, o lucro sumiu.</p>
    <h3>O que se sustenta</h3><ul>
      <li>Acertar muito não é lucrar: 71% de acerto ainda perdeu dinheiro.</li>
      <li>A odd de fechamento prevê melhor que a odd de antes. Por isso o app mede você contra ela.</li>
      <li>Pegar preço acima do fechamento é bom sinal, mas não garante lucro: a regra do preço bom ficou 4,5% acima dele e mesmo assim terminou no vermelho.</li>
      <li>Sorte engana por muito tempo. Uma vantagem de 5% em odd 2,00 só aparece com uns 3.200 palpites.</li></ul>
    <h3>O que é mito</h3><ul>
      <li>“Dobrar depois de perder recupera.” Só aumenta o tamanho da perda.</li>
      <li>“Combinada de favoritos é segura.” Com margem de 5% por jogo, cinco jogos devolvem em média 78 de cada 100.</li>
      <li>“Favorito dá lucro.” Ele só costuma perder menos que a zebra.</li></ul>
    <p class="note">Dados: TipsAudit (CC BY 4.0, tipsaudit.com). Contas em estudo/teste_historico.py. Se o jogo está pesando, o CVV atende de graça no 188.</p></div>`;
  return {anotar,fechar,resolver,vencer,desenhar,ligasDoFecho,ligasPendentes,fraseClv,num,sinal,pc,csv,ESTUDO,zerarDemo:()=>{demoL=null}};
})();
