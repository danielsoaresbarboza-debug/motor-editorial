/* Motor D27: transforma o texto do slide em buscas curtas.
   "Por que James Dyson errou 5.000 vezes o mesmo aspirador?" vira "James Dyson" e "vacuum cleaner".
   Os bancos de foto leem palavras, não frases, e quase todos só em inglês. */
(() => {
'use strict';
const raso = t => String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const lista = t => new Set(t.trim().split(/\s+/));
// palavras que não aparecem em foto nenhuma
const VAZIAS = lista(`nessa nesse nesta neste dessa desse desta deste daquela daquele naquela naquele pergunta perguntas resposta respostas
a o as os um uma uns umas de do da dos das em no na nos nas por pelo pela pelos pelas para pra pro com sem sob sobre entre ate apos desde contra durante e ou mas porem so que quem qual quais quanto quanta quantos quantas quando onde como porque porque pois se ja nao sim nem mais menos muito muita muitos muitas pouco pouca poucos poucas todo toda todos todas tudo nada algo alguem ninguem cada outro outra outros outras mesmo mesma mesmos mesmas proprio propria este esta estes estas esse essa esses essas isso isto aquele aquela aqueles aquelas aquilo ele ela eles elas eu tu voce voces nos lhe lhes me te seu sua seus suas meu minha meus minhas nosso nossa dele dela deles delas aqui ali la agora hoje ontem amanha antes depois sempre nunca ainda tambem assim entao enquanto talvez quase bem mal
ser era eram foi foram sao sou e esta estao estava estavam ter tem tinha tinham teve tiveram ha houve fazer faz fez fizeram feito feita ir vai vao foi dar deu dao dizer diz disse dizem poder pode podem podia ver viu veja vem veio vir querer quer queria saber sabe sabia ficar ficou fica passar passou usar usou usa usava virar virou vira criar criou cria comecou comecar continuar continua continuou precisa precisava errou errar mudou mudar vendeu vende vendia comprou compra parece parecia chamar chama chamado deixar deixou existir existia existe nasceu perdeu ganhou achou pensou decidiu levou custava custa chegou trocar trocado ensina ensinou mostrou mostra
vez vezes coisa coisas jeito forma maneira modo parte partes tipo lado ponto caso casos exemplo ideia motivo razao resultado resultados problema problemas virada definicao contexto comeco fim final inicio meio meses mes ano anos dia dias hora horas semana minuto segundo mil milhao milhoes bilhao bilhoes cento reais dolar dolares numero numeros primeiro primeira segunda terceiro ultima ultimo novo nova novos novas grande grandes pequeno pequena maior menor melhor pior bom boa certo certa errado errada verdade mentira gente pessoa pessoas alguma algum alguns algumas nenhum nenhuma tanto tanta tal
foto fotos imagem vertical horizontal tela cheia close fundo escuro escura claro clara luz lateral terco baixo cima titulo banco livre marca divulgacao credito quadro quadros sequencia slide mostrando vista visto perto longe frente estilo ambiente cena detalhe plano
the a an of in on at to for from with without and or but by as is are was were be been this that these those his her its their he she it they who what which how why when where very more most some any one two into over under up down out off looking showing taking photo picture image background close-up closeup shot view light dark moody soft side`);
// português -> inglês, para o que mais aparece nos carrosséis
const EN = {};
`aspirador=vacuum cleaner;prototipo=prototype;inventor=inventor workshop;invencao=invention;engenheiro=engineer;engenharia=engineering;oficina=workshop;garagem=garage;fabrica=factory;maquina=machine;motor=engine;ferramenta=tools;patente=patent drawing;laboratorio=laboratory;cientista=scientist;ciencia=science;experimento=experiment;robo=robot;tecnologia=technology;computador=computer;notebook=laptop;celular=smartphone;telefone=telephone;aplicativo=smartphone app;codigo=programming code;programador=programmer;internet=internet;dados=data;servidor=server room;inteligencia artificial=artificial intelligence;foguete=rocket;satelite=satellite;espaco=outer space;astronauta=astronaut;lua=moon;planeta=planet;aviao=airplane;aeroporto=airport;piloto=pilot;carro=car;automovel=car;corrida=race;caminhao=truck;moto=motorcycle;bicicleta=bicycle;trem=train;navio=ship;barco=boat;estrada=road;rua=street;ponte=bridge;cidade=city;predio=building;arranha-ceu=skyscraper;casa=house;quarto=bedroom;sala=living room;cozinha=kitchen;banheiro=bathroom;chuveiro=shower;banho=shower water;torneira=faucet;agua=water;cano=pipes;encanamento=plumbing;filtro=water filter;porta=door;janela=window;mesa=table;cadeira=chair;movel=furniture;moveis=furniture;lampada=light bulb;relogio=watch;espelho=mirror;livro=book;livros=books;biblioteca=library;escola=school;aluno=student;professor=teacher;universidade=university;caderno=notebook writing;caneta=pen;papel=paper;desenho=drawing;pintura=painting;quadro=painting;artista=artist;arte=art;museu=museum;escultura=sculpture;fotografia=photography;fotografo=photographer;camera=camera;filme=movie;cinema=cinema;ator=actor;atriz=actress;diretor=film director;musica=music;musico=musician;cantor=singer;cantora=singer;banda=band concert;show=concert;guitarra=guitar;piano=piano;disco=vinyl record;teatro=theater;televisao=television;radio=radio;jornal=newspaper;jornalista=journalist;revista=magazine;escritor=writer;poeta=poet;
empresa=office building;empresas=office building;escritorio=office;empresario=businessman;empreendedor=entrepreneur;fundador=founder startup;chefe=boss office;funcionario=employee;funcionarios=employees;trabalhador=worker;trabalho=work;reuniao=business meeting;equipe=team;contrato=contract;loja=store;lojas=store;mercado=market;supermercado=supermarket;prateleira=store shelf;shopping=shopping mall;cliente=customer;clientes=customers;vendedor=salesman;vendas=sales;embalagem=packaging;caixa=cardboard box;entrega=delivery;pacote=package;dinheiro=money;preco=price tag;moeda=coins;cartao=credit card;investidor=investor;bolsa=stock market;grafico=chart;crise=crisis;falencia=bankruptcy;processo=lawsuit court;tribunal=court;juiz=judge;advogado=lawyer;leilao=auction;propaganda=advertising;publicidade=advertising;outdoor=billboard;anuncio=advertising;campanha=advertising campaign;logotipo=logo design;designer=designer desk;design=design;
roupa=clothes;roupas=clothes;moda=fashion;vestido=dress;tenis=sneakers;sapato=shoes;joia=jewelry;perfume=perfume;maquiagem=makeup;creme=skin cream;pele=skin;cabelo=hair;xampu=shampoo;shampoo=shampoo;beleza=beauty;corpo=body;mao=hands;maos=hands;olho=eye;olhos=eyes;rosto=face portrait;cerebro=brain;coracao=heart;medico=doctor;medicina=medicine;hospital=hospital;remedio=medicine pills;saude=health;academia=gym;treino=workout;corredor=runner;atleta=athlete;futebol=football;jogador=football player;estadio=stadium;torcida=crowd stadium;bola=ball;basquete=basketball;surfista=surfer;praia=beach;mar=sea;oceano=ocean;onda=wave;rio=river;lago=lake;montanha=mountain;floresta=forest;arvore=tree;flor=flower;jardim=garden;fazenda=farm;campo=field;ceu=sky;nuvem=clouds;chuva=rain;neve=snow;inverno=winter;verao=summer;sol=sun;noite=night;fogo=fire;fumaca=smoke;penhasco=cliff;ilha=island;deserto=desert;costa=coast;litoral=coastline;piscina=swimming pool;hotel=hotel;
cafe=coffee;xicara=coffee cup;comida=food;restaurante=restaurant;cozinheiro=chef;pao=bread;carne=meat;churrasco=barbecue;pizza=pizza;hamburguer=hamburger;fruta=fruit;chocolate=chocolate;doce=candy;sorvete=ice cream;leite=milk;cerveja=beer;vinho=wine;garrafa=bottle;copo=glass;refrigerante=soda;lata=can;
homem=man;homens=men;mulher=woman;mulheres=women;crianca=child;criancas=children;menino=boy;menina=girl;bebe=baby;pai=father;mae=mother;filho=father and son;familia=family;casal=couple;esposa=wife;amigo=friends;amigos=friends;jovem=young person;idoso=elderly man;multidao=crowd;rei=king;rainha=queen;princesa=princess;presidente=president;policia=police;detetive=detective;ladrao=thief;prisao=prison;guerra=war;igreja=church;castelo=castle;cachorro=dog;gato=cat;cavalo=horse;passaro=bird;peixe=fish;leao=lion;animal=animal;brinquedo=toy;boneca=doll;jogo=game;videogame=video game;xadrez=chess;quebra-cabeca=puzzle;mapa=map;bussola=compass;viagem=travel;mala=suitcase;turista=tourist;correio=mail;carta=letter;fila=queue people;escada=stairs;labirinto=maze;alvo=target;trofeu=trophy;medalha=medal;construcao=construction;tijolo=bricks;madeira=wood;metal=metal;aco=steel;vidro=glass;plastico=plastic;lixo=trash;sacola=plastic bag;saco=bag;poeira=dust;sujeira=dirt;limpeza=cleaning;tapete=carpet;carpete=carpet;ventilador=fan;secador=hair dryer;ciclone=cyclone;serraria=sawmill;energia=electricity;bateria=battery;cabo=cable;solidao=loneliness;medo=fear;tristeza=sadness;alegria=joy;cansaco=tired person;ansiedade=anxiety;estresse=stress;silencio=silence;fracasso=failure;erro=mistake;sucesso=success;criatividade=creativity;segredo=secret;tempo=clock time;memoria=old photographs;futuro=future city;historia=history archive`.replace(/\n/g,'').split(';').forEach(p => { const [a,b] = p.split('='); if (b) EN[a] = b; });
// existem no dicionário, mas quase nunca rendem boa foto: só entram se não houver coisa melhor
const VAGAS = lista('historia tempo erro sucesso fracasso segredo futuro memoria crise criatividade medo tristeza alegria silencio trabalho processo mercado campo dados corpo jogo');
const semPlural = p => [p, p.replace(/oes$/,'ao'), p.replace(/ais$/,'al'), p.replace(/eis$/,'el'), p.replace(/ns$/,'m'), p.replace(/res$/,'r'), p.replace(/s$/,'')];
const GUARDA = 'd27_termos'; let VINDO = {}; try{ VINDO = JSON.parse(localStorage.getItem(GUARDA)||'{}'); }catch(e){}
const acha = p => { for (const x of semPlural(p)) if (EN[x]) return EN[x]; return VINDO[p] || ''; };
const limpa = t => String(t||'').replace(/\*\*|==/g,'').replace(/\s+/g,' ').trim();
// terminações de verbo e de advérbio: só valem para palavra que o dicionário não conhece
const VERBO = /(?:ou|aram|eram|iram|ava|avam|iam|ando|endo|indo|ar|er|ir|mente|asse|esse|isse|aria|eria|iria|arem|erem)$/;

/* Nomes próprios: James Dyson, Nova York, Jolie. Palavra que só tem maiúscula por abrir a frase não conta. */
function nomes(textos){
  const conta = new Map(), duvida = new Map(), poe = (m,n) => m.set(n,(m.get(n)||0)+1);
  for (const cru of textos){
    const t = limpa(cru); if (!t || (t.length > 8 && t === t.toUpperCase())) continue;
    const re = /\p{Lu}[\p{L}\d’'-]*(?:\s+(?:(?:de|da|do|dos|das|von|van|del|di|la|le)\s+)?\p{Lu}[\p{L}\d’'-]*)*/gu; let m;
    while ((m = re.exec(t))){
      let p = m[0].split(' '), abre = m.index === 0 || /[.!?:…“"(]\s*$/.test(t.slice(0,m.index));
      while (p.length && (VAZIAS.has(raso(p[0])) || (abre && p.length > 1 && (acha(raso(p[0])) || VERBO.test(raso(p[0])))))){ p.shift(); abre = false; }
      while (p.length && VAZIAS.has(raso(p[p.length-1]))) p.pop();
      const n = p.join(' '); if (n.length < 3 || /^(?:US|IA|EUA|CEO|PIB|TV|DNA|Janeiro|Fevereiro|Março|Abril|Maio|Junho|Julho|Agosto|Setembro|Outubro|Novembro|Dezembro|Instagram)$/i.test(n)) continue;
      poe(abre && p.length === 1 ? duvida : conta, n);
    }
  }
  for (const [n,q] of duvida) if (conta.has(n) || [...conta.keys()].some(k => k.split(' ').includes(n))) conta.set(n,(conta.get(n)||0)+q);
  // "Dyson" sozinho é o mesmo "James Dyson"
  const l = [...conta].sort((a,b) => b[1]-a[1] || b[0].length-a[0].length);
  return l.filter(([n]) => !l.some(([k]) => k !== n && k.split(' ').length > n.split(' ').length && (' '+k+' ').includes(' '+n+' '))).map(([n]) => n);
}
const palavras = t => (limpa(t).match(/[\p{L}][\p{L}-]+/gu)||[]);
/* Coisas que dá para fotografar, da mais forte para a mais fraca. */
function coisas(pesos, fora){
  const nota = new Map(), tira = new Set(fora.flatMap(n => raso(n).split(/\s+/)));
  for (const [t,peso] of pesos){ const vi = new Set(); palavras(t).forEach(p0 => { const p = raso(p0); if (p.length < 3 || VAZIAS.has(p) || tira.has(p) || vi.has(p) || VINDO[p] === '') return; const sabe = acha(p); if (!sabe && (p.length < 5 || VERBO.test(p))) return; vi.add(p); nota.set(p,(nota.get(p)||0)+peso*(VAGAS.has(p)?.5:sabe?2.5:1)); }); }
  return [...nota].sort((a,b) => b[1]-a[1]).map(([p]) => p);
}
/* Frase em inglês comprida vira as três palavras que importam. */
function curta(t){ const p = String(t).trim().split(/\s+/); if (p.length <= 4) return p.join(' '); return p.filter(x => x.length > 2 && !VAZIAS.has(raso(x.replace(/[^\p{L}-]/gu,'')))).map(x => x.replace(/[.,;:!?]/g,'')).slice(0,3).join(' '); }
const textosDe = s => [s.titulo, s.palavra, s.subtitulo, s.corpo, s.titulo ? '' : s.texto, s.texto2, s.citacao, s.etiqueta, ...(Array.isArray(s.itens)?s.itens.map(i => typeof i === 'string' ? i : (i.titulo||'')+'. '+(i.texto||'')):[])].filter(x => typeof x === 'string' && x);
const paraNome = s => textosDe({...s, etiqueta:''});   // etiqueta costuma vir com Iniciais Maiúsculas
const nomesDoCarrossel = C => nomes([...(C.slides||[]).flatMap(paraNome), ...(C.slides||[]).map(s => s.pessoa ? 'com '+s.pessoa : '')]);
/* As buscas de um slide: primeiro os nomes, depois as coisas. Tudo curto. */
function doSlide(sl, C){
  const todos = nomesDoCarrossel(C), aqui = nomes([...paraNome(sl), sl.nota||'']).map(n => todos.find(k => k === n || (' '+k+' ').includes(' '+n+' ')) || n).filter((n,i,a) => a.indexOf(n) === i), out = [];
  const poe = t => { t = limpa(t); if (t && !out.some(x => (' '+raso(x)+' ').includes(' '+raso(t)+' '))) out.push(t); };
  if (sl.pessoa) poe(sl.pessoa);
  aqui.slice(0,2).forEach(poe); if (!aqui.length && todos[0] && todos[0].includes(' ')) poe(todos[0]);   // o nome principal do carrossel vale para todos os slides
  String(sl.busca||'').split(/[|;]/).map(s => s.trim()).filter(Boolean).slice(0,5).forEach(t => poe(curta(t)));
  const daqui = coisas([[sl.nota,2.2],[[sl.titulo||sl.texto,sl.palavra].filter(Boolean).join('. '),2],[[sl.corpo,sl.subtitulo,sl.etiqueta].filter(Boolean).join('. '),1]], todos), geral = coisas((C.slides||[]).map(s => [textosDe(s).join('. '),1]), todos);
  if (sl.cena && !sl.busca) poe(curta(sl.cena));
  const falta = Math.max(sl.busca ? 1 : 3, 5-out.length);
  { const ate = out.length+falta; for (const p of daqui){ if (out.length >= ate) break; if (acha(p) || out.length < 3) poe(acha(p)||p); } } if (out.length < 5) geral.filter(acha).slice(0,3).forEach(p => poe(acha(p)));
  return out.slice(0,7);
}
/* O que o Daniel digita: palavras curtas ficam como estão, frase vira palavras-chave. */
function doTexto(q, C){
  const conhecidos = C ? nomesDoCarrossel(C) : [], out = [], poe = t => { if (t && !out.some(x => raso(x) === raso(t))) out.push(t); };
  for (const t of String(q).split(/[|;]/).map(limpa).filter(Boolean)){
    const p = t.split(' ');
    if (p.length <= 4){ const en = p.length === 1 ? acha(raso(t)) : ''; if (en) poe(en); else poe(t); continue; }
    const ns = nomes([t, ...conhecidos.filter(n => raso(t).includes(raso(n))).map(n => 'com '+n)]); ns.slice(0,2).forEach(poe); const co = coisas([[t,1]], ns); co.slice(0,3).forEach(x => poe(acha(x)||x)); if (!ns.length && !co.length) poe(curta(t));
  }
  return out.slice(0,7);
}
const ehNome = (t, C) => { const r = ' '+raso(t)+' '; return nomesDoCarrossel(C).some(n => r.includes(' '+raso(n)+' ')) || (C.slides||[]).some(s => s.pessoa && r.includes(' '+raso(s.pessoa)+' ')); };
/* Palavra que o dicionário não tem: a Wikipédia diz como se chama em inglês. Um pedido por carrossel, e a resposta fica guardada. */
let parado = 0;
async function prepara(C){
  if (Date.now() < parado) return;
  const todos = nomesDoCarrossel(C), falta = [...new Set((C.slides||[]).filter(s => s.foto).flatMap(s => coisas([[s.nota,2],[textosDe(s).join('. '),1]], todos).slice(0,4)))].filter(p => !acha(p) && VINDO[p] === undefined).slice(0,40);
  if (!falta.length) return; parado = Date.now()+60000;   // um pedido por minuto, mesmo se der erro
  const certo = {}; for (const s of (C.slides||[])) for (const p of palavras([s.nota,...textosDe(s)].join(' '))) certo[raso(p)] = p.toLowerCase();
  try{ const r = await fetch('https://pt.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=langlinks&lllang=en&lllimit=100&titles='+encodeURIComponent(falta.map(p => certo[p]||p).join('|')), {signal:AbortSignal.timeout(4000)}); if (!r.ok) return; const j = await r.json(); if (!j.query) return;
    const de = {}; for (const x of [...(j.query.normalized||[]), ...(j.query.redirects||[])]) de[x.to] = [...(de[x.to]||[]), x.from, ...(de[x.from]||[])];
    for (const pg of Object.values(j.query.pages||{})){ const en = pg.langlinks && pg.langlinks[0] && pg.langlinks[0]['*']; for (const f of [pg.title, ...(de[pg.title]||[])]){ const k = raso(f); if (falta.includes(k)) VINDO[k] = en ? en.replace(/\s*\(.*\)$/,'').toLowerCase() : ''; } }
    try{ localStorage.setItem(GUARDA, JSON.stringify(VINDO)); }catch(e){}
  }catch(e){}
}
window.D27T = {doSlide, doTexto, prepara, ehNome, nomes, nomesDoCarrossel, curta};
})();
