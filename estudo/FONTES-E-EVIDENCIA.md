# Fontes e evidência (consulta em 19/12/2026)

## Lei, antes de tudo
MP 1.394, de 25/09/2026: proíbe explorar, ofertar, intermediar e divulgar apostas de quota fixa, também por sites de fora (art. 1º). Não pune quem aposta nem cita ferramentas de análise, mas veda conteúdo que "facilite o acesso" dirigido ao público brasileiro (art. 16, §1º). Prorrogada em 11/11/2026; a página do Congresso indica validade até 04/03/2027. Isto é leitura, não parecer jurídico.
https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/Mpv/mpv1394.htm · https://www.congressonacional.leg.br/materias/medidas-provisorias/-/mpv/175871

## Fontes
| Fonte | Grátis | Pago mais barato | Cobertura | Navegador | Termos |
|---|---|---|---|---|---|
| The Odds API (the-odds-api.com) | 500 créditos/mês, sem histórico | US$ 30: 20 mil créditos | Séries A e B, Libertadores, Europa; sem Copa do Brasil; sem região br; Pinnacle e Betfair Exchange; escanteios e cartões | Sim | Permite exibir, guardar e uso comercial; proíbe revender dado bruto |
| OddsPapi (oddspapi.io) | 250 pedidos/mês | Sem preço público | Séries A e B, Bet365, KTO, Pinnacle; histórico de até 3 casas | Sim | Proíbe redistribuir; não fala de cache |
| odds-api.io | Fechado para contas novas | R$ 359/mês, 2 casas | Casas .br aparecem fora do ar por causa da MP | Sim | Proíbe redistribuir |
| SportsGameOdds | 2,5 mil objetos, sem Brasil | US$ 99 | - | Proíbe chave no navegador | Apagar tudo ao cancelar |
| Sportmonks | Sem odds | € 29 + odds a partir de € 24 | 5 ligas | Não | Proíbe armazenar |
| Pinnacle API | Fechada ao público desde 23/07/2025 | - | - | - | - |
| football-data.org (dados) | 12 competições, com Brasileirão A | Odds: € 15 | Placar atrasado | Só localhost | Crédito obrigatório |
| openfootball (dados) | Tudo, CC0 | - | Séries A e B desde 2018, sem odds | Sim | Uso livre |

API-Football, OpticOdds e Betfair: preço ou cobertura não confirmados. football-data.co.uk bloqueia agentes de IA no robots.txt: não usar por robô. FBref e Understat: não raspar.

Grátis: The Odds API + openfootball. Paga barata: The Odds API de US$ 30, que libera histórico. Nenhuma fonte foi testada com chave real.

## Teste histórico (teste_historico.py, resultado.json)
Dados: TipsAudit, CC BY 4.0 (7.348 jogos) e OddsIntel, CC BY-NC 4.0 (3.626 jogos com os três mercados). Ajuste até 20/09; teste de 21/09 a 27/10.
- Preço bom de 3% ou mais: +9,2% no ajuste; -8,3% no teste (520 palpites, faixa de -20,5% a +4,3%), mesmo ficando 4,5% acima do fechamento.
- Chance de 60% ou mais: acertou 70,5% e perdeu 2,0% (faixa de -7,6% a +3,7%).
- Retirada da margem: potência, Shin e proporcional empatam nestes dados. A potência segue por evidência externa (arxiv.org/pdf/2604.17194).
- Fechamento prevê melhor que o preço anterior: perda log 0,0037 menor, faixa de 0,0018 a 0,0057, período inteiro.
- Modelo de gols: +1,5 previsto 77,1%, real 77,0%; ambas marcam 53,5% contra 56,0%; favorito com +2,5 gols 34,1% contra 35,3%. Multiplicar as chances soltas daria 29,2%, errado.
- A correção de empates (rho) melhorou um mercado e piorou outro: não entrou.
Limites: faixas tratam as opções do mesmo jogo como independentes; só 5 semanas de teste; Brasil com 101 jogos no teste, pouco para concluir.

## Referências principais
Kaunitz e outros (arxiv.org/pdf/1710.02824): lucro modesto, p = 0,089, contas limitadas. Whelan (karlwhelan.com/Papers/Parlays.pdf): casas retiveram 19,2% nas múltiplas e 4,9% no resto. Kelly cheio quebrou 100% das bancas no futebol (arxiv.org/pdf/2107.08827); um quarto de Kelly com teto é a conta usada na v5.
