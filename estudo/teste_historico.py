"""Teste historico do Apostas v5. Uso: python -I teste_historico.py tipsaudit.csv oddsintel.csv
Regras fixadas antes de ver o resultado: ajuste ate 20/09/2026, teste de 21/09 em diante (TipsAudit avisa que
antes disso o 'melhor preco' podia nao estar mais disponivel). OddsIntel: ajuste 10-16/10, teste 17-22/10."""
import csv,sys,math,json
import numpy as np
rng=np.random.default_rng(20261219); OUT={}
def prop(O): q=1/O; return q/q.sum(1,keepdims=True)
def potencia(O):
    q=1/O; a=np.full(len(O),.2); b=np.full(len(O),5.)
    for _ in range(60):
        m=(a+b)/2; g=(q**m[:,None]).sum(1)>1; a=np.where(g,m,a); b=np.where(g,b,m)
    p=q**((a+b)/2)[:,None]; return p/p.sum(1,keepdims=True)
def shin(O):
    q=1/O; B=q.sum(1,keepdims=True); a=np.zeros(len(O)); b=np.full(len(O),.4)
    f=lambda z:(np.sqrt(z[:,None]**2+4*(1-z[:,None])*q*q/B)-z[:,None])/(2*(1-z[:,None]))
    for _ in range(60):
        m=(a+b)/2; g=f(m).sum(1)>1; a=np.where(g,m,a); b=np.where(g,b,m)
    p=f((a+b)/2); return p/p.sum(1,keepdims=True)
def ll(P,y): return -np.log(P[np.arange(len(y)),y])
def ic(x,n=4000):
    x=np.asarray(x); 
    if len(x)<5: return [None,None]
    m=x[rng.integers(0,len(x),(n,len(x)))].mean(1) if len(x)<3000 else np.array([x[rng.integers(0,len(x),len(x))].mean() for _ in range(1500)])
    return [round(float(v),4) for v in np.percentile(m,[2.5,97.5])]
def r4(x): return round(float(x),4)
# ---------- 1. TipsAudit ----------
R=[r for r in csv.DictReader(open(sys.argv[1],encoding='utf-8-sig')) if r['result'] and r['pin_close_home'] and r['best_soft_home']]
S=('home','draw','away'); col=lambda p:np.array([[float(r[p+'_'+s]) for s in S] for r in R])
A,F,M=col('pin_open'),col('pin_close'),col('best_soft'); y=np.array(['1X2'.index(r['result']) for r in R])
T=np.array([r['kickoff_utc'][:10]>='2026-09-21' for r in R])
print('jogos',len(R),'ajuste',(~T).sum(),'teste',T.sum())
print('\n[A] Retirada da margem no fechamento da Pinnacle (perda log, menor = melhor)')
met={'proporcional':prop,'potencia':potencia,'shin':shin}
for nome,m in (('ajuste',~T),('teste',T)):
    L={k:ll(f(F[m]),y[m]) for k,f in met.items()}
    for k,v in L.items():
        d=v-L['proporcional']; print(nome,k,round(v.mean(),5),'dif vs proporcional',round(d.mean(),5),ic(d))
        OUT[f'margem_{nome}_{k}']=[r4(v.mean()),round(float(d.mean()),5)]
    for k,O in (('gravado',A),('fechamento',F)): print(nome,k,'potencia',round(ll(potencia(O[m]),y[m]).mean(),5))
print('margem media Pinnacle fechamento',round(((1/F).sum(1)-1).mean(),4),'| media das casas',round(np.mean([float(r['market_margin_avg_pct']) for r in R]),2))
PA,PF=potencia(A),potencia(F); W=np.eye(3)[y]
def linha(nome,masc,O):
    i=np.where(masc); 
    if not len(i[0]): print(nome,'sem apostas'); return
    luc=O[i]*W[i]-1; clv=O[i]*PF[i]-1
    print(f"{nome}: n={len(luc)} acerto={W[i].mean():.1%} odd media={O[i].mean():.2f} ROI={luc.mean():+.2%} IC95={ic(luc)} CLV={clv.mean():+.2%} IC95={ic(clv)} CLV>0={np.mean(clv>0):.0%}")
    OUT[nome]=dict(n=len(luc),acerto=r4(W[i].mean()),roi=r4(luc.mean()),roi_ic=ic(luc),clv=r4(clv.mean()),clv_ic=ic(clv))
EV=M*PA-1
for nome,m in (('ajuste',~T),('teste',T)):
    print(f'\n[B] Estrategias, periodo de {nome}'); t=m[:,None]&np.ones((1,3),bool)
    linha(nome+' apostar em tudo, Pinnacle',t,A)
    linha(nome+' chance>=60%, Pinnacle',t&(PA>=.6),A)
    linha(nome+' chance>=60%, melhor preco',t&(PA>=.6),M)
    linha(nome+' apostar em tudo, melhor preco',t,M)
    for e in (0,.02,.03,.05): linha(f'{nome} valor>={e:.0%}, melhor preco',t&(EV>=e)&(EV<.25),M)
    linha(f'{nome} valor>=3% e odd<=4',t&(EV>=.03)&(EV<.25)&(M<=4),M)
print('\n[C] O CLV separa as apostas boas das ruins? (melhor preco, todas as opcoes, periodo de teste)')
t=np.repeat(T[:,None],3,1); clv=(M*PF-1)[t]; luc=(M*W-1)[t]
for a,b in ((-1,-.05),(-.05,-.02),(-.02,0),(0,.03),(.03,.5)):
    k=(clv>=a)&(clv<b); print(f'CLV {a:+.0%} a {b:+.0%}: n={k.sum()} ROI={luc[k].mean():+.2%} IC95={ic(luc[k])}'); OUT[f'clv_{a}_{b}']=[int(k.sum()),r4(luc[k].mean()),ic(luc[k])]
BR=np.array(['Brazil' in r['league'] for r in R]); print('\nBrasil A+B:',BR.sum(),'jogos; teste',(BR&T).sum()); linha('Brasil valor>=3%',(BR&T)[:,None]&(EV>=.03)&(EV<.25),M)
# ---------- 2. Modelo de gols ----------
import itertools
G=10; fac=np.array([math.factorial(k) for k in range(G+1)],float); K=np.arange(G+1)
def grade(l,a,rho):
    M_=np.outer(np.exp(-l)*l**K/fac,np.exp(-a)*a**K/fac)
    if rho: M_[0,0]*=1-l*a*rho; M_[0,1]*=1+l*rho; M_[1,0]*=1+a*rho; M_[1,1]*=1-rho
    return M_/M_.sum()
I,J=np.meshgrid(K,K,indexing='ij'); H=(I>J);D=(I==J);AW=(I<J);O25=(I+J>2);O15=(I+J>1);BT=(I>0)&(J>0)
def tabela(rho):
    ls=np.arange(.1,5.01,.04); g=[(l,a) for l in ls for a in ls]
    X=np.zeros((len(g),4));Z=np.zeros((len(g),4))
    for n,(l,a) in enumerate(g):
        m=grade(l,a,rho); X[n]=[m[H].sum(),m[D].sum(),m[AW].sum(),m[O25].sum()]; Z[n]=[m[BT].sum(),m[O15].sum(),m[H&O25].sum(),m[AW&O25].sum()]
    return X,Z
Q=[r for r in csv.DictReader(open(sys.argv[2],encoding='utf-8-sig')) if r['1x2_home_fair_p'] and r['ou25_over_fair_p'] and r['btts_yes_fair_p']]
P=np.array([[float(r[k]) for k in ('1x2_home_fair_p','1x2_draw_fair_p','1x2_away_fair_p','ou25_over_fair_p')] for r in Q])
bm=np.array([float(r['btts_yes_fair_p']) for r in Q]); h=np.array([int(r['home_goals']) for r in Q]); a=np.array([int(r['away_goals']) for r in Q])
TT=np.array([r['kickoff_utc'][:10]>='2026-10-17' for r in Q]); yb=(h>0)&(a>0); y15=h+a>1; fv=P[:,0]>=P[:,2]; yc=np.where(fv,h>a,a>h)&(h+a>2)
ber=lambda p,y:-np.where(y,np.log(np.clip(p,1e-6,1)),np.log(np.clip(1-p,1e-6,1)))
print('\n[D] Mercados calculados (OddsIntel):',len(Q),'jogos, teste',TT.sum())
def prever(rho):
    X,Z=tabela(rho); s=[]
    for i in range(0,len(P),200):
        d=((P[i:i+200,None,:]-X[None])**2*np.array([1,1,1,2])).sum(2); s.append(Z[d.argmin(1)])
    return np.concatenate(s)
res={rho:prever(rho) for rho in (0,-.03,-.06,-.09,-.12,-.15,.03,.06)}
for rho,Z in res.items(): print(f'rho={rho:+.2f} AJUSTE ambas marcam: perda {ber(Z[:,0],yb)[~TT].mean():.5f} | previsto {Z[~TT,0].mean():.1%} real {yb[~TT].mean():.1%}')
best=min(res,key=lambda r:ber(res[r][:,0],yb)[~TT].mean()); print('rho escolhido no ajuste',best); OUT['rho']=best
for rho in dict.fromkeys((0,best)):
    Z=res[rho]; co=np.where(fv,Z[:,2],Z[:,3]); ind=np.where(fv,P[:,0],P[:,2])*P[:,3]
    print(f'TESTE rho={rho}: ambas marcam perda {ber(Z[:,0],yb)[TT].mean():.5f} (previsto {Z[TT,0].mean():.1%}, real {yb[TT].mean():.1%}; mercado direto perda {ber(bm,yb)[TT].mean():.5f}, previsto {bm[TT].mean():.1%}; dif {ic((ber(Z[:,0],yb)-ber(bm,yb))[TT])})')
    print(f'   +1.5: perda {ber(Z[:,1],y15)[TT].mean():.5f} previsto {Z[TT,1].mean():.1%} real {y15[TT].mean():.1%} | favorito+over: perda {ber(co,yc)[TT].mean():.5f} previsto {co[TT].mean():.1%} real {yc[TT].mean():.1%}; multiplicando as chances soltas {ind[TT].mean():.1%} perda {ber(ind,yc)[TT].mean():.5f}')
    OUT[f'gols_{rho}']=dict(btts=[r4(Z[TT,0].mean()),r4(yb[TT].mean())],o15=[r4(Z[TT,1].mean()),r4(y15[TT].mean())],combo=[r4(co[TT].mean()),r4(yc[TT].mean())],combo_ind=r4(ind[TT].mean()))
json.dump(OUT,open(sys.argv[3],'w'),indent=1) if len(sys.argv)>3 else None
