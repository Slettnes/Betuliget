import type {
  DifficultyTier,
  LetterTile,
  LexiconMode,
  RoundPuzzle,
  WordleLetterState,
} from '../types/game';
import { DICTIONARY_HU_WORDS } from './hungarianDictionaryData';
import {
  DIALECT_ANCHOR_WORDS_8,
  DIALECT_WORD_SET,
  FIVE_LETTER_DIALECT_TARGETS,
  SIX_LETTER_DIALECT_TARGETS,
  isValidDialectWord,
} from './hungarianDialects';
import { tokenizeHungarianGraphemes } from './hungarianGraphemes';

const LETTER_POINTS: Record<string, number> = {
  A: 1,
  E: 1,
  T: 1,
  L: 1,
  N: 1,
  S: 1,
  K: 2,
  I: 2,
  O: 2,
  R: 2,
  Á: 3,
  É: 3,
  G: 3,
  M: 3,
  Z: 3,
  B: 4,
  D: 4,
  V: 4,
  H: 4,
  J: 4,
  P: 4,
  Ó: 5,
  Ö: 5,
  Ü: 5,
  U: 5,
  F: 5,
  C: 5,
  Ő: 7,
  Ű: 8,
  Í: 7,
  Ú: 7,
  Y: 6,
  X: 8,
  Q: 9,
  W: 8,
};

export function getLetterPoints(char: string): number {
  return LETTER_POINTS[char.toLocaleUpperCase('hu-HU')] ?? 2;
}

export function getDifficultyTier(length: number): DifficultyTier {
  if (length <= 4) return 'Könnyű';
  if (length === 5) return 'Közepes';
  if (length === 6) return 'Haladó';
  return 'Mester';
}

const LENGTH_BASE_SCORE: Record<number, number> = {
  3: 15,
  4: 35,
  5: 65,
  6: 115,
  7: 190,
  8: 310,
};

export function scoreWord(word: string, comboCount: number) {
  const upper = word.toLocaleUpperCase('hu-HU');
  const len = upper.length;
  const baseLengthScore = LENGTH_BASE_SCORE[len] ?? Math.max(15, len * 35);
  let letterPoints = 0;
  for (const ch of upper) {
    letterPoints += getLetterPoints(ch);
  }
  const comboMultiplier = Math.min(1.5, 1 + Math.max(0, comboCount - 1) * 0.1);
  const rawScore = (baseLengthScore + letterPoints * 6) * comboMultiplier;
  const score = Math.round(rawScore);

  return {
    score,
    baseLengthScore,
    letterPoints,
    comboMultiplier: Number(comboMultiplier.toFixed(1)),
    difficulty: getDifficultyTier(len),
  };
}

// Válogatott 8 betűs magyar horgonyszavak változatos betűkészlettel (természet, évszakok, zene, otthon, mesterségek)
export const ANCHOR_WORDS_8: string[] = [
  'erdőszél',
  'holdfény',
  'patakvíz',
  'tölgyfák',
  'napsütés',
  'napsugár',
  'vadrózsa',
  'búzaföld',
  'csermely',
  'gyöngyök',
  'harmatos',
  'pillangó',
  'boglárka',
  'harangok',
  'szőlőmag',
  'gyümölcs',
  'barackfa',
  'mandulás',
  'bodzatea',
  'kakukkfű',
  'rozmarin',
  'fenyőfák',
  'nyírfaág',
  'nádasban',
  'tóparton',
  'folyóvíz',
  'vitorlás',
  'evezősök',
  'szigetek',
  'csigaház',
  'kavicsok',
  'homokvár',
  'hajnalok',
  'reggelik',
  'estefelé',
  'éjszakai',
  'szélvész',
  'záporeső',
  'szitálás',
  'harmatok',
  'hópehely',
  'kandalló',
  'parázsló',
  'kemencék',
  'kalácsok',
  'könyvtár',
  'történet',
  'verseket',
  'dallamok',
  'furulyás',
  'festmény',
  'szobrász',
  'agyagból',
  'kerámiák',
  'tányérok',
  'abroszok',
  'ablakból',
  'legelőre',
  'bárányok',
  'kiskutya',
  'kiscicák',
  'fülemüle',
  'pacsirta',
  'seregély',
  'képeslap',
  'koszorúk',
  'fűszálak',
  'kőszikla',
  'tengerész',
  'madárdal',
  'őzikének',
  'méhészet',
  'galambok',
  'szőnyege',
  'aranyhal',
  'alkonyat',
  'bársonya',
  'csörgőfa',
  'erdőlakó',
  'fűszeres',
  'fűzfafák',
  'gombázók',
  'hárfások',
  'iránytűk',
  'jázminok',
  'jégvirág',
  'kalendár',
  'kápolnák',
  'kálvária',
  'ködmönök',
  'kőfaragó',
  'labirint',
  'lápvidék',
  'mágneses',
  'mandolin',
  'melódika',
  'óraműves',
  'pagonyok',
  'parabola',
  'porcelán',
  'sámándob',
  'szalonka',
  'szfinxek',
  'tábortűz',
  'tájképző',
  'üvegfúvó',
  'vadkacsa',
  'vándorló',
  'varázsló',
  'zafírkék',
  'zongorás',
  'zöldhátú',
];

// Kötőszavak, névmások, határozószavak, igekötők (ragozás nélkül)
const FUNCTION_AND_INVARIANT_WORDS = `
akár aki akik akit akinek akiknek akkor alá alatt alig alól ama ami amik amit
amíg amikor amúgy annak annál annyi arra arról azt aztán azon azokat azok
azért által bár belőle belül benn benne bizony csak csupán dehogy egy egyedül
egyet egyik együtt elég ellen elő elől előre előtt első ennél ennyi erre erről
esetleg ezek ezeket ezer ezred ezért ezt fel felé felett felül föl fölé fölött
fönn főleg gyakran ha habár hanem hány hátha hát hiszen hogy hogyan hol holnap
honnan hova hová húsz ide idén igen így illik inkább innen innét iránt ismét
itt jaj jer jó jobb jobbra jócskán jól kettő két kicsit ki kik kiket kinek
kint kívül köz közé közel között külön lassan le legalább legyen lehet lenne
lesz lett ma maga magát majd majdnem már más másfél másik mások meg még mégis
mellé mellett mellől mennyi merre mert miért míg miket mikor millió milyen
mind minden mindig mindjárt mint minta mintha mit miután mivel most mögé mögött
mögül múlt nagyon nálad nálam nála neked nekem neki nekik nekünk nem néha
néhány nélkül nincs noha nyolc oda okkal olyan onnan ott ők őket ön önök össze
öt pedig persze pont rá rajta reá rég régen rögtön sajnos saját sem semmi
senki soha sok soká sokan sokat sokkal sose sosem száz szemben szerint szét
szinte talán tavaly tehát teljesen tényleg te ti tíz több tovább túl túlsó úgy
úgyis újra utána utóbb vajon valaki valami valóban van vannak veled vele
velük velem viszont vissza volt voltak volna
`;

// Gazdag 3-8 betűs magyar szótár (főnevek, igék, melléknevek, növények, állatok, természet, tárgyak)
const RAW_HUNGARIAN_WORDS = `
abrosz abroszok ablak ablakok ablakból adó adók adós agy agyag agyagból agyar agyak
ajak ajkak ajtó ajtók akad akác akácfa akácok akácos akar akna aknák akol alagút
alak alakok alap alapok álca álcák álcás áll állam állat álló alma almák álom álmok
alom alsó alvó ámít anya anyák anyu apa apák apó ápol apró ár árak áram áras arany
arány arc arcok árny árnyék árok árpa áruk árul árus árva ásó ásók átok átkok ázik
áztat ág ágak ágas ágy ágyak ágyú áhítat
bab baba babák babok bábu bábuk bács bácsi badar bádog bagoly baj báj bajok bájos
bak bakk bakok bal bál bálok bálna balra bánat bánt bánya bár bárány bárányok barát
bárka barlang barack barackfa barna barom bátor bázis bebúj becs bejárat béka békák
béke békék bél bélel bélyeg bér bérek bérel béres berek berkenye bérlet beszéd beszél
beteg betű betűk bibe bika bikák billen bíz bízik bóbita bocs bódé bodza bodzatea
bog bogár boglárka boka bokor bokrok bolha bolt boltok boly bolygó bolond bomba boncol
bont bor borok borít borjú boróka bors borsó ború borús borz bot botok bozót bő bőg
bőr bőrök bőven buborék bucska búcsúz búg buja búj bújik bukik bukó buli bunda bunkó
bús búsul bútor búza búzaföld bükk bükkfa bűn bűnök bűvös bűz
cafrang cápa cápák cél célok cég cégek cékla cerna cédrus cica cicák cikázik
cikk cím címek címer cinke cipő cipők cipó cipók ciprus citrom col comb copf cövek
cucc cukor csaj csákó csal család csaló csalók csap csáp csapda csapó csat csata
csaták csattog csavar csel csend csendes csenget csepp cser cserép cserje csermely
csésze csészék csiga csigaház csík csíkok csikó csillag csillagok csinos csipa
csipke csíp csípő csíra csíz csoda csodák csók csóka csomag csomó csonk csont
csónak csoport csorba cső csönd csöpp csőr csöves csúcs csúf csuk csuka csukló
csúszik csűr
dac dacos dada dagad dajka dal dalok dallam dallamok dáma dara darab darázs daru
darvak dátum déd dedó dél déli dér derék dérlepte derül deszka dézsa diák diákok
dió diók diófa diófák díj díjak dísz díszek díszt divat dob dobál dobok dobog doboz
dohány dolog dolgok domb dombok dongó donga döf dől dörgő dörög drága drót dúcol
dudor dugasz dug dugó duhaj duma durva dús dúl dűl dűlő dűnék dűne
eb ebek ebéd ecet ecset ecsettel édes édesek édesség ég égő égen éger éget éhes
éj éjek éjjel éjszaka éjszakai ék ékek ékes él élek éles élet élez élő élmény
előd emel ember emberek emlék emlő enyh enyhe enyv ép épen épít épül épület epe
eper eprek erdő erdők erdőszél erő erők erős erősek ér érek érem érez érik érint
érő ért érte érték érzel érzék ész északi észlel eső esők esős esik est este
estefelé esték eskü eszik ét étel etap etet evés evez evező evezős evezősök ezüst
fa fák fából facsar fagy fagyos fahéj fahéjas faj fajok fáj fájdalom fáklya fakó
fal falak falat falu falvak falvakba fánk fánkok far fárad farkas farok farag fás
fasor fazék fazekas fázik fecske fecskék fed fedél fedő fehér fej fejek fejes fejet
fejt fekete fekszik fekvő felhő felhők fellép fém fémek fen fenék fény fények fényes
fénylő fenyő fenyők fenyőfák fér férfi férj ferde fest festő festmény feszes fésű
fészek fészke fiatal fiú fiúk fia fiók fióka fitty figyel finom fizet fog fogad
fogak fogas fogoly fogó fok fokok fokoz folt foltok folyik folyó folyók folyóvíz
fon fonál fonat font fontos forog forr forrás forró foszlik foszt fotó fő főz
főzelék főnök föld földek földes fúj fújó fújt fúr fúró fut futó fül fülek fülke
fülemüle fű függ függő függöny fürge fürdő fürj füst füstös fűt fűz fűzfák fűzfa
fűszál fűszálak
gabona gágog galamb galambok galagonya gally gallyak garas garat gát gátak gaz
gazda gazdag gáz gázok gép gépek gereblye gerinc gerjed gesztenye gida gidák
giliszta gomb gombok gomba gombák gond gondok gondol gondos gondoz gonosz gólya gőz
gőg gödör gömb göndör görcs görbe görög gubó guggol gumi gúnya gúz gyalog gyalu
gyanta gyár gyárak gyász gyékény gyenge gyep gyér gyere gyerek gyertya gyík gyilok
gyógyít gyom gyomor gyopár gyors gyökér gyöngy gyöngyök gyönyör győz gyűjt
gyűl gyümölcs gyűr gyűrű gyűrűk
hab habok habos had hadak hadsereg hagy hagyma haj hajak hajó hajók hajóút
hajóutak hajlik hajnal hajnalok hajnali hajt hajsza hal hál hála halad halász hall
hallgat háló halom halott halvány hamar hamis hamu hang hangok hangos hangya hány
hányás hápog harag harang harangok harangoz harc harcok harcos harkály harisnya
hármas három hárs hársfa has hasad hasas haszon hat határ hatás hát hátak háti
hátra hattyú hava havas haza hazai ház házak házas házikó hegedű hegedűs hegy
hegyek hegyes hely helyek helyes helyez henger henyél herceg hernyó hét hetek hetes
hetven heves hév héj héja hiba hibák híd hidak hideg higgadt híg hím hímes hír
hírek híres hisz hív hívó hivatal hó hóbort hóember hóembert hópehely hód hódok
hódít hold holdak holdfény holmi holnap homály homlok homok homokvár hon hónap honi
hord hordó horgony horgonyok horgász horog hosszú hoz hozam hő hők hős hősi hű
hűl hűs hűség hűvös hull hulla hullám huny hurka húr húrok hús húsok húsz húz húzó
ibolya ide idéz idő idők időjárás idős ifjú igaz igazi igáz ige igék igény ígér
íj íjak iker ikrek ikra illat illik ima imák imád indul ing ingek ingat int
integet inas ipar iram irat irigyel ír író írás iroda iskola iskolás ismer iszap
iszik itthon ital italok itat ív ívek ível íz ízek ízes ízlel ízű izom izmok izzad
izzó
jajgat január jár járat járda járdák járó járom jártas játék játékok játszik java
javas javít jávor jég jegek jeges jegy jegyek jel jelek jelen jelez jeles jelző
jóság jövő juh juhok juhar juhász július június jut jutalom jutalmak
kabát kabátok kacag kacs kacsa kacsák kádár kagyló kagylók kakaó kakas kakukk
kakukkfű kalács kalácsok kalap kalapok kalauz kalász kalitka kalóz kamra kanca
kandalló kanál kanalak kanyar kanyargó kap kapa kapák kapar kapás kapca kapó kapor
kapu kapuk kar karok karácsony karaj karika karima karó karóra kár károk káros
kárpit karton kas kasza kása katona katica kavics kavicsok kazal kazán kábít kád
kádak kávé kávés kávéházi kedv kedves kedvez kék kékes kel kelet keleti kell kellemes
kelme kemence kemencék kemény ken kenyér képes képeslap képez kép képek képlet kér
kéreg kérek kerék kerek kerekek keret kérés kereszt keres kerít kert kertek kertész
kért kés késő kész készít keserű kesztyű két kéz kezek kever kevés kézzel kiabál
kicsi kígyó kímél kín kínál kincs kincsek kint király kirándul kis kiscica kiscicák
kiskutya kísér kíséret kísért kíván klakk koca kocka kocsi kókusz kolbász komor
komp konok konty konyha kopár kopik kopog kor kór korán korlát korom korsó kos
kosár koszorú kotta kovács kóbor kóró kő kövek köves köd ködös ködösödő köhög
kökény kölcsön köles költ költő könny könnyű könyök könyv könyvek könyvtár köpeny
köpönyeg kör körök kőris körte körül köszön köszönet köt kötél kötés kötet kötő
köz közép közös kuka kukac kulcs kulcsok kupec kúp kupac kút kutak kutya kutyák
küld külső küszöb küzdelem küzd kvíz
láb lábak lábas láda ládák lágy lak lakás lakások lakat lakik lakk lakkok lakkos
lakó lakoma láng lángok lankás lant lantos lantosok lány lányok lap lapok lapos
lapát láp lápos lárma lassú lát látó látogat latol látvány láva láz lázas labda
labdák leány lebeg lecke ledől lejtő lehel lehet lejt leküzd lélek lelkek lelkes
lekvár lemez lendül leng lengő lép lépcső lépés lepke lepkék lerak les lesz leszáll
létra levél levelek leves levegő lila liliom liba libák liget ligetek lik lista ló
locs locska locsog lovak lovag lovas lop lóhere lomb lombok lomha lusta lúg luk
lyuk lyukas lőszer
macska macskák madár madarak madárdal mag magok magas magány magzat máj május
makacs makk makkok malac malom malmok mama manó mandula mandulás mar marad marék
marha március máris markol márvány márványt mászik másol mátka máz mázas meder
medve medvék meggy meggyes megy megye méh méhek méhész méhészet meleg melegek
mell mellett mellé mély mélyen mén menet mennyezet ment mente mentes menny menő
mer meredek merész mér méreg mérő merül mese mesék mesél mesés mester messze
metsz mez mező mezők méz mézes mi miatt micsoda míg millió mirigy mise mocsár
mód módok mogyoró móka mókus mókusok mókusnak moha mohás molnár mond monda mondat
moraj morog morzsa mos mosoly mosolyog most mostoha mozdul mozgó mozog mozi múlik
múlt munka munkás murva mustár mutat mutató mű műhely műsor művész
nadály nád nádas nádasban nagy nagyobb nap napok napos nappal napsugár napsütés
narancs nárcisz nász négy négyes nehéz néma nemes nemzet nép népek népesség név
nevek nevel neves nevet nevez néz néző nézet nő nők női növekedik nővér nős nyáj
nyak nyakak nyál nyár nyarak nyárfa nyári nyárs nyavalya nyávog nyel nyelv nyelvek
nyer nyerés nyereg nyers nyest nyíl nyílik nyír nyírfa nyírfaág nyit nyitott
nyolc nyom nyomok nyomat nyomor nyög nyúl nyulak nyugalom nyugodt nyugszik nyújt
nyűg nyűgös
ó óra órák óriás óv óvatos óvó ózon odú odúk ok oka okos okoz okosság olaj olajos
olasz old oldal oldalak oldó olcsó olt oltár olvad olvas olvasgat omol omlik oroszlán
orr orrok orvos oszlik oszt oszlop ostor ostya otromba otthon óvoda öböl öblös
öcs öcsém ököl öklök ökör ökrök öl ölel ölt öltözik ölyv ölyvek ömlik önző önt
öntöz ördög öreg öregek örök öröm örömök örül őr őrök őriz őrs őrült ős ősök ősz
őszinte őszilomb őz őzek őzgida őzike őzikének ösvény öt ötlet ötös öv övek övez
pacsirta pad padok padlás padláson páfrány pajta pajzs pálca pálma pánik pap
papok papír paplan papucs pár pára páros párol parázs parázsló paripa park part
parton pásztor patak patakok patakvíz pattan patkó páva pázsit pecsét pehely pék
pékek példák példa pénz per perc percek perem perzsel pete petty pettyes piac pici
pihen pilla pillangó pince pincében pinty pintyek pipacs pipa pirít piros pislog
piszok pite piték pitypang platán pókháló pók pókok polc polgár pont pontos ponty
por porok poros porzik postás pótol pohár poharak pörög pörkölt prém préda próba
puha pukk puffan pult pulóver puska puszta puttony püspök
rab rabok rabló rác ragad ragoz rág rágó raj rajok rajz rajzol rak rakás rakat
rakomány rák rákok randi rang ránt ráz rázza reál rebeg recseg reggel reggelek
reggeli reggelik regény regényes rém rémek rémiszt rend rendes rendez rendőr
reng rejt rejtek rejtély répa répák repül repülő rés rész részek részlet rét
rétek rétes rév révén réz rezes rezeg ribizli rigó rigódal ritka rím rímek robaj
rohan rokka rokon rom romok rombol roncsol ronda ront ropog rost rosta rovar
rozsda rozmarin róka rókalyuk rózsa rózsák rózsás rög rögök rögös rövid rügy
rügyek rüh rút
sajt sajtok sakál sakk salak saláta sál sálak sápad sápít sár sárga sarj sarjú
sarok sarkok sarló sás sátor sav savas seb sebek sebes sebez segít segéd selyem
selymes sepru seprű ser sereg seregély serény serleg sertés séta sétál sí sík
síkos síp sír sírós sivatag só sók sós sóhaj sóhajt sok soká sólyom sólymok
som sor sorok sors sorsok sör sörény sörös sötét sötétség sugár suhan suhog
súg súly súlyos sül süldő süllyed sün sünök sünöknek sürget sürgős sűrű süt
süti sütő szabad szab szabó szag szagol száj szájak szál szálak száll szállás
szám számok száma számol szán szánalmas szánkó szánkózó szárny szárnyak szarv
szarvas szárít száraz szász szatócs száz század szed szeg szegény szegély
szeglet szegfű szék székek szekér szél szelek szeles szellő szélmalom szélvész
szem szemek szemes szemét személy szén széna szép szépek szer szerep szerény
szerencse szerel szeretet szeret szerez szerda széria szerszám szeszély szigor
szikra szikla szil szilfa szilaj szilva szilvás szív szívek szíves szívós szín
színek színes színház szitál szitálás szita szitakötő szivárvány szobor szobrász
szoba szobák szokás szoknya szomjas szomorú szomszéd szoros szorong szorul szó
szavak szósz szótár sző szőke szőlő szőlőmag szőnyeg szőnyege szörny szörp
szőrme szösz szövetség szöveg szú szúr szúnyog szünet szürke szüret szűr szűrő
szűz szül szülő szülők
tábla táblák tábor tag tagok táj tájak takar takaró talál talaj talány találkozik
talp talpak támasz támad tan tanács tanár tanít tanul tanya tányér tányérok
tapad tapint tapsol taps tar tara taraj tár tárak tárgy tarka tarkó tart
tartalmas tartály társ társak táska tatár tavaly tavasz tavak távol távlat tea
teás teáskanna tehén tehenek teher tej tejes tekereg tekint teker teknő teknős
telik teljes tél telek teli telkek templom tenger tengerész tenyér tenyész tér
terek terebély terem terít természet tervez test testek testvér tesz tető tetők
tetszik tett tettek téved téves tévé tevés téglák tégla tinta tipp tiszt tiszta
tisztás tíz tizes tó tavak több többség tőke tölgy tölgyek tölgyes tölgyfák tölt
töltelék tömb tömeg tömör tömlő töpreng tör törik török töröl törpe törvény
törzs történik történet tövis trófea tud tudás tudós tudósok tulipán túr túró
tusa tusol tuti tű tűk tükör tükrök tündér tűnik türelem türelmes tüske tüskés
tűz tüzek tüzes tűzhely tűzhelye tyúk tyúkok
udvar udvarok ugrál ugrik ujj ujjak unoka unalom urak utas utasok utazik utca
utcák utolsó út utak utal új újak újdonság újság úszik úszó úszkál
üdít üdülő üdv üdvöz üget ügynök ügy ügyes ügyfél ül ülés ültet ünnep ünnepel
ürge üröm üres üreg üreges űr üst üstök üt ütés ütem üveg üvegek üzen üzenet üzlet
üzletek űz
vacog vacsora vad vadak vadas vadász vadrózsa vág vágány vágás vágó vágy vágyak
vaj vajas vak vakok vakond válasz választ válik váll vállak vállal vályú vám
vámok vánszorog vár várak város városi varázs varjú varjak varr varrás vas vasak
vasal vasút vásár vásárol vászon váz vázlat védelem véd védő vég végek véges
végre végső végzet vékony vél vélemény vén véna vendég vér veréb verebek verem
vereség vers versek verseket vesz veszély veszít vet vetés vetít vezető vezér
vezetés víg vigasz vigyáz vihar viharos világ világít világító világos villám
villan villa villák villog virág virágok virágzik virágos virrad visel visz
viszket viszony vitorla vitorlás vitázik vív vívó víz vizek vizes vízpart vízesés
vizsga voksol volán vonal vonalak vonat vonatok vonó vonz völgy völgyek vörös
vöröses
zab zabál zaj zajok zajos zakó zaklat zálog zár zárak zárt zápor záporeső zátony
zátonyok zsák zsákok zseb zsebek zsemlék zsemle zsendül zsibong zsineg zsiráf
zsold zsong zsongó zúg zúgó zuhan zuhany zúz zúzmara zúzmarás zuzmó zümzög zöld
zöldek zöldell zöldség zömök zöngés zörög zúza
alkonyat ámbra ametiszt árnyló asztrál bábszín bajusz balzsam bársony bazalt
bíborkék bóbiskol borostyán búvóhely bűbáj cégér citera csattan csillám csipet csobog
csörgő csutka délibáb dicsfény donga döngöl dübög éléskamra eperfa erdőlakó fácán
fáklyás faragás fűszeres gátőrség gerle gólyahír gömbhal gyantás gyöngyház hajladoz
hajnalka hamvas hárfa hárfás hetyke hímzés honvágy hóvirág hőforrás idill ikrázó
illatos iránytű írisz jázmin jégvirág kaláka kalandor kalendár kámfor kánon kápolna
káposzta karaván kastély kavarog kender kelepce kereng kincstár kolomp korall korona
körtefa ködmön köszméte kőfaragó kőrisfa kútgém labirint lajtorja lámpás lápvidék
lencse liliomos lobogó lúdtoll mágneses májvirág málna mandolin manna márványos
mécsvilág melódika merengés mezsgye mogyorós mozaik műkincs napóra nefelejcs nyoszolya
opál opálkő orgona ormótlan pagony palást pálinka parlag patvar pejlovak pezsget
pityóka porcelán ragadozó rajongó recsegő rémálom révész révület rokokó rókabőr
rőt sajtol sámándob sápkór sárkány szalonka szatír szellős szelence szikrázó
szilánk szirt szomj tábortűz tájképző talizmán táncrend tárnics tarló tárogató
teknőc tekergő tücsök tünemény tündérke üstökös üvegfúvó vadalma vadkacsa vándorló
varázsló verőfény zafír zafírkék zöldhátú zongorás zsinór
`;

// Magyar Értelmező Kéziszótár (ÉKsz.) kiegészítő törzsszókincs: klasszikus irodalmi,
// választékos, köznyelvi és természeti 3–8 betűs alapalakok a teljes lefedettségért
const EKSZ_CORE_SUPPLEMENTS = `
ábránd ácsorgó ádáz aggály aggódik ágaskod áhít ajándék ajnároz ájtatos akadoz
akarat akármi akaszt áldás áldott áldoz áldozat alél aljas alkot almanach álmodik
álmos álruhás áltat aludt aluszik alvég ámul ámulat andalog angyal bánik bánkódik
bágyadt bájol bajnok bajusz bálvány bámul bánatos bántó banya bánya barázda bárd
bárha bárki barmok barnul bárszék basák bátorság becses becsül becsület bédő békés
békít békül belső belsős bélyeg béna bénít bénul berzenked besúgó betér beteges
betegség betűz bezár bíbor biceg bicska biggyed bíró bírál bírság birtok bitorol
bizalom bizalmas bízó bizserg biztat bizonyos bóbita bólint bolondos bolyong bomlik
bonyolít borbély borong borongós boros borotva borsos borul borzad borzong boszorka
botlik botorkál bősz bőszül bővebb bővíti bővül bölcs bölcső böngész börtön bőséges
búcsú búcsúzik bujdosik bukdácsol bukfenc bukta bukkan buktató buktat bulizik bunyó
burján burkol burkolat burok búsong búsul buta butaság butul buzgó buzdít buzdul
bűbáj bűbájos bűnös bűnhődik bűvöl bűvész bűzlik bűzös
cafat cáfol cammog cár cári céda céh cékla célpont célzás céloz cenzor cenzúra
cérna cibál cicoma cikkely cikornya cimbora cimpák cinkos cipész cipel cipőfűző
ciprus cirkál cirógat citera citromos civakod civódik cövek cubák cucclizik cukrász
cukros csábít csábos csacsi csacska csajka csáklya csákány csalamád csakis csalfa
családos csalán csalárd csalétke csalogat csámcsog csapás csapda csapong csapott
csapszék csárdás csarnok csárda csatang csatár csatlak csatol csatos csattan csattog
csavarog csavaros csépel cserél cseresz cserkész csermely cserép csészék csévél
csicser csiga csigázik csikland csikorg csikorog csikós csillap csillám csillog
csimpasz csín csinál csinosít csíny csípés csipet csipkés csipog csípős csírázik
csirke csitít csitul csíz csoda csodál csodás csókol csókos csókolóz csomós csomóz
csonka csonkít csontos csontváz csoport csordul csordás csorgó csorog csorbít
csoszog csóva csóvál csőd csődör csökevén csökken csököny csönd csöndes csöpög
csöpp csöppec csőr csőrös csősz csőstül csúcsos csúcsra csúfít csúfol csúfos
csuklik csukott csukva csúnya csúnyul csupa csupán csupasz csupor csúszda csúszkál
csúszós csutka csücsök csücsül csügg csügged csüggeszt csülök csüng csürhe csűr
dacol dagály dagaszt dagadt dajkál dalia dalol dálnok dámvad danol dara darabol
darál darázs daróc daru darvak dárda deka délceg delej delel delelő délibáb
délután derék dereng derű derűs derül derűlát derít derült derűre derüs deszka
dévaj dézsa dézsmál diadal diák diéta díjaz díjment diktál dínom diófa diós díszeleg
díszes díszít díszlet díszter divatos dobhárty dobol dobozol dolog dologház dolgos
dombor domború dombos donga dongó dorombol dorong dózis döbben döbbent döfés döglik
dölyf dölyfös dömper döngöl dönget dönt döntés döntő dörgés dörög dörzsöl dőzsöl
dráma drámáz drámai drótoz dúc dúcol dudál dudor dudorász dugasz dugdos dugul duhaj
dukkóz dulakod duma dumál dunszt durcás durmol durran durrog duruzsol durva durvul
dúsul dúskál dúslak duzzad duzzog dübög dübörög düh dühös dühöng dühödt dűl dűlő
dűlőút dűne dühít
ebadta ebéd ebédel ebihal ecet ecetes ecset ecsetel edény edz edzés edzett edző
efféle egér egerek egész egészen egésszé égerfa éget égető égett égi égisze égbolt
égtáj éhes éhezik éhínség éhomra éjjel éjjeli éjszaka éjszakáz ék ékel ékes ékesít
ékesség ekhós ékít éktelen elad eladó elájul elalszik elámul elbánik elbújik elbukik
elcsábít elcsen elcsép elcsitul eldob eldől eldönt elé elébe elébed eléged eléggé
elégia elegy elegyít eleinte eleje elejt elem elemez elemző elérik elernyed eleség
elesik életmű életszín életút életter életű élénk élénkül élesít élesed éleszt éleszti
éléskam elér elérés elérhet elérkez elesett elfaj elfajul elfárad elfed elfeled elfér
elfog elfogad elfogy elfojt elfordul elfut elgázol elgyeng elhagy elhal elhallg elhalva
elharap elhárít elhatár elhelyez elhervad elhesseg elhízik elhord elhoz elhúz elhűl
elindul elintéz elismer eliszik elítél eljár eljegyez eljön eljut elkap elkapkod elken
elképzel elkér elkerít elkerül elkészít elkésik elképed elkölt elköszön elköt elkövet
elkulcs elküld ellát ellátás ellazít ellazul ellem ellenes ellenfél ellenőr ellenség
ellenáll ellép ellensz elles ellop elmászik elmélked elmegy elmerül elmesél elmélet
elmés elmetél elmos elmosód elmozdul elmúlik elmulaszt elnagyol elnéz elnyel elnyer
elnyom elnyújt elnyűtt elold elolt elolvad elolvas elomlik eloszt elöl elölről előad
előadó előbb előbbi előd előkelő előkész előleg előlép előny előnyös előre előrelát
előröl először előtt előtte előző előzmény előz előzés előzetes elpadló elpártol elpazar
elpirul elpuszt elragad elrág elrak elránt elrejt elrepül elriad elront elrothad elrúg
elsápad elsiet elsiklik elsír elsimít elsodród elszab elszalad elszáll elszámol elszán
elszed elszédül elszeg elszéled elszenved elszökik elszór elszunny eltakar eltalál
eltart eltékoz eltelik eltépel eltér eltérít elterjed elterül eltesz eltéved eltép
eltilt eltitkol eltol eltompul eltör eltörik eltöröl eltűnik eltűr eltűri elun elunja
elúszik elutasít elutazik elül elültet elüt elűz elv elvág elvágyik elválaszt elválik
elvállal elvár elvárás elvásik elver elvész elveszít elveszt elvet elvetél elvezet
elvisel elvisz elvon elvonul elvörös elzár elzárkóz elzavar elzeng elzúg elzüllik
émelyeg emel emelked emelő emészt emészti emez emitt emlék emlékez említ emlő emse
én enék enged engedély engedel engedő engeszt enni ennivaló ennyibe ennyien ennyire
ennyit enyész enyészet enyh enyhe enyhít enyhül enyv enyvez epe epekedik epés eper
eperfa épít építés építész építmény építő építkez épül épülés épület eposz éppeg
éppen éppenség éppúgy épség epres érc érces ércek érdem érdemel érdemes érdes érdek
érdekel érdekes érdekli érdeklőd erdő erdős erdőszél ered eredet eredeti eredmény eredő
érék ereget ereje erejű érek érem érett érettség érez érzék érzékel érzékeny érzéki
érzelem érzelmes érzés érzet érzi érző érlel érlelőd érmék érme ernyed ernyő erő erőd
erőfesz erőkar erőlköd erőmű erős erősít erősöd erőtlen erőszak érsek ért értelem
értelmi értelmes értesít értesül érték értékel értékes értékű értés érthető érti értő
érv érvel érvény érvényes érzelg érzelgős érzelem ész esedez esedékes esély esélyes
esemény esendő esernyő eset esetleg esetlen esetleges esett esik esket eskü esküdt
esküszik esküvő eső esős esőzés esőzik esőcsepp esőkabát esővíz est este estély
estefelé estére esthajnal eszmél eszmélet eszmény eszményi eszme eszmei eszperen esztendő
eszterga eszik étel étkezik étkezés étkes étlap étlen étvágy etalon etap etet etetés
etető etika etikai etűd evés evez evezés evező evezős evickél ez ezelőtt ezen ezentúl
ezért ezüst ezüstös ezred ezredes ezredik ezres ezer
fábián fácán facér facsar fagy fagyal fagyi fagyos fagyott fagyaszt fagykár fagyöngy
fahéj fahéjas faj fajzat fajta fajtájú fajul fáj fájdal fájdalom fájlal fájó fájós
fáklya fakad fakaszt fakó fakul faképnél fal falak falat falatoz falaz falánk faldos
falka falu falusi falvak falvédő fáma fánk fánkok fantázia fapados far farag faragás
faragó fárad fáradt fáradal fáraszt fáradoz farkas farok farol farsang fás fásít
fásul fásult fasor fatalis fattyú fátyol fátyolos fazék fazekas fázik fázós fázékony
február fecseg fecske fecskend fed fedd feddés fedél fedélzet fedez fedezék fedezet
fedő fedős fedett fegyelem fegyenc fegyver fegyház fehér fehéred fehérít fehérje
fejébe fejel fejes fejetlen fejez fejezet fejkendő fejt fejtés fejtő fejtető fejsze
fék fékez fékező fekete feketed feketít fekszik fektet fekvés fekvő fél féle félelem
felel felelet felelős feleség felett felettes félév félénk félfül felhő felhős felhőzet
félidő felkel felkelés felkiált felláng fellép fellépés fellobban felmér felnő felnőtt
félő félős félre félretesz felség felső felsőfok felszáll felszed felszín feltár
feltétel feltesz feltűnik felüdül felül felület felülről felügyel felvág felvár felvevő
felvidít felvilág felvirág felvisz felvon felvonó felvonul felvázol felvet felzúg fém
fémes fémjel fémből fen fene fenék feneket feneked fenés feng fenn fennen fennhang
fennkölt fennsík fennszó fenntart fenntartó fennáll fennmarad fenség fenséges fenső
fent fenti fenyít fenyő fenyőfa fenyves fény fényes fényesít fényez fénykép fénykor
fénylik fénylő fénysugár fénytelen fényűző fér férce fércek férfias férfi férj férjes
ferde ferdít ferdül fergeteg fertály fertő fertőz fertőzés fésű fésül fésülköd fészek
fészkel fészkelőd feszes feszít feszül feszült feszület fest festék festés festmény
festő festői feszt fesztelen fia fiacska fiatal fiatalod fiaskó ficánkol ficereg ficam
ficamít ficsúr fidres figyel figyelem figyelmes figyelmez figyeltet figuráz fű fűz fűzfa
fűzér fűző fűződik fűszál fűszer fűszeres fűt fűtés fűtő fűtött függ függő függöny
függvény fül fülbe fülke fülledt füllent fülemüle fürdő fürdik fürdős fürge fürj fürkész
fürt fürtös füst füstöl füstös fütty füttyent fütyül fütyörész füves füvesít
gabona gácsér gádor gágog gáláns galamb galagonya galád gáláz galéria gally gallyaz
galuska gálya gáncs gáncsol garabonc garád garas garasos garat garázda garázs gardrób
gát gátol gátlás gátlástal gátló gátőr gaz gazda gazdag gazdagít gazdagod gazdaság
gazdálkod gazember gazfickó gazol gazos gazság gáz gázol gázos gázsija gége geleszt
gém gémbered gémes gép gépesít gépész gépies gépír gépezet gerely gereblye gerenda
gerezd gerinc gerinces gerjed gerjeszt gerle gesztenye gesztus gida giliszta gipsz
gipszel gír gímszarv gitár gitároz gőg gőgös gőz gőzöl gőzös göb göböly göcög gödör
gödörke gömb gömböly gömböc göndör göndörít görcs görcsöl görcsös görbe görbít görbül
gördesz görget görnyed görög görögdin görögös göröngy göröngyös gubó gubbaszt gubanc
gubancol gúla gulyás gumi gumis gumó gúny gúnya gúnyol gúnyos gurguláz gurigáz gurít
gurul gusztus gúz gúzsba gyalog gyalogol gyalogos gyalu gyalul gyalázat gyaláz gyalázó
gyám gyámol gyámolt gyámság gyanakod gyanaksz gyanú gyanús gyanúsít gyanta gyantás
gyapjú gyapjas gyár gyáras gyáros gyárt gyártás gyártó gyarapít gyarapod gyarló gyász
gyászol gyászos gyáva gyávaság gyékény gyenge gyengéd gyengít gyengül gyep gyepes
gyepál gyér gyérít gyérül gyerek gyerekes gyermek gyermeki gyertya gyérül gyík gyilkol
gyilkos gyilok gyógyít gyógyul gyógyszer gyógymód gyom gyomlál gyomor gyomros gyopár
gyors gyorsít gyorsul gyorsaság gyök gyökér gyökerez gyökeres gyöngy gyöngyös gyöngyöz
gyönyör gyönyörű gyötör gyötrelem gyötrőd győz győzelem győztes gyújt gyújtás gyújtós
gyúl gyúlékony gyullad gyulladt gyűjt gyűjtés gyűjtő gyűjtemén gyűl gyűlés gyűlik
gyűlölet gyűlöl gyűlölt gyűlölköd gyümölcs gyűr gyűrődik gyűrött gyűrű gyűrűs gyűrűz
hab habar habarcs habos habozik habzik habzsol had hadakoz hadar hadász haderő hadfi
hadjárat hadnagy hadsereg hadtest hadvisel hagy hagyaték hagyma hagymás hagyomán hagyott
haj hajas hajadon hajaz hajcsár hajdani hajdanán hajdina hajít hajkefe hajlaj hajlam
hajlamos hajlat hajlék hajlékony hajlik hajlít hajlong hajnal hajnali hajnalod hajnalka
hajó hajókáz hajós hajózik hajsza hajszál hajszol hajt hajtás hajtó hajtóka hajtogat
hal halad haladás haladó halál halálos halandó halánték halászat halász halászik halaszt
halvány halványul halom halmoz halott halotti halva hamar hamari hamarkod hamis hamisít
hamiskás hamu hamvas hamvaz hamvad hang hangos hangosít hangol hangsúly hangszer hangulat
hangya hangyász hánt hántol hány hányad hányás hányaveti hánykol hányódik hápog harácsol
harag haragos haragsz haragít haragvó harang harangoz haránt harap harapás harapós harc
harcias harcol harcos hárfa hárfás hárít harkály harisnya harmad harmadik harmadol
harmat harmatos hármas harmonik három hárs hársfa harsan harsány harsog harsona has
hasáb hasad hasadék hasal hasas hasít hasogat haszon hasznos hasznosít használ használat
használt hasztalan hat hatály hatályos határ határos határoz határozat hatás hatásos
hatékony hatodik hatol hatos hatvan hattyú hát háta hátas háti hátra hátrál hátrány
hátrányos hátsó hátul hátulsó hátizsák háttér hava havas havazik havazás havi haza hazafi
hazai hazajár hazátlan hazudik hazug hazugság hebehurg hec heccel hegedű hegedül hegedűs
hegy hegyes hegyez hegyhát hegyi hegylánc hegység hegytető hegyvidék héj héja héjas hej
hejehuja hely helyes helyesel helyesít helyett helyettes helyez helyezked helyi helyiség
helyszín helytáll helytelen helység henger hengerel hengeres henyél herceg hercegnő herél
hering hernyó hervad hervaszt hét hetedik hetenkén hetes heti hétfő hétköznap hétvége
hetven hetyke hevül heves hevesked hevít hév hézag hézagos hiba hibás hibátlan hibázik
híd hídőrség hideg hideged hidegvér higgadt higgad híg hígít hígul hím hímes hímestoj
hímez hímzés hínár hinta hintáz hintázik hintőpor hintó hír hírhedt híres hírlik hírnév
hírnök hírül hírvivő hisz hiszékeny hisztis hiteget hitel hiteles hitelkép hiteltel hites
hitetlen hitvány hív hívás hivatás hivatkoz hivatal hivatalos hivatott híve hívek híves
hívő hívogat hízik hízott hizlal hó hóbort hóbortos hóember hófehér hópehely hótakaró
hóvirág hód hódít hódítás hódító hódol hódolat hódoló hófúvás hold holdas holdfény
holdkór holdtölt holmi holnap holnapi holt holtan holttest holtig homály homályos homlok
homlokzat homok homokos homokóra homokvár hon honi honfitárs honlap honos honosít honvágy
hón hónalj hónap hónapos hord horda hordár hordó hordoz hordozó horgany horgász horgászik
horgol horgony horgonyoz horog horpad horpasz horzsol hosszú hosszabb hosszant hosszúság
hoz hozadék hozam hozat hozomány hő hőfok hőforrás hős hősi hősies hősködik hőskor hőség
hőskölte hőmérő hű hűl hűs hűség hűséges hűsít hűsöl hűtlenség hűtlen hűvös hűt hűtő
hull hulla hulladék hullám hullámos hullámzik hullat hullócsil humán humor humoros huny
hunyorg hunyorít hunyászk hurka hurkol hurok hurcol húr húros húroz hús húsos húsvét
húsvéti húsz huszadik huszas huszon húz húzás húzódik húzódoz húzogat
ibolya idegen ideges idegesít ideg idegi idei idején idejű ideál ideális idén idő időben
időjárás időköz időpont idős időszerű időtlen időzik idill idilli ifjú ifjúság ifjabb
igaz igazán igazgat igazi igazít igazodik igazság igáz ige igehirdet igekötő igéző igény
igényel igényes igénytelen ígér ígéret ígérget ígéretes így íj íjász íjaz iker ikrek ikra
ikrázik illan illat illatos illatoz illem illedelm illeget illemtan illendő illet illeték
illetékes illetlen illető illik illő illusztr ima imád imádat imádkozik imádó imázs imbolyog
imént iménti immár imhol inal inas incselked inda indás index indít indíték indítvány
indul indulás indulat indulatos induló ing ingat ingadoz ingatag ingázik ingen inger ingerel
ingerléke ingerült ingyen ingyenes ingyom ín inak inség int integet intés intéz intézet
intézked intézmény intim iny íny ínyenc ipar ipari iparkodik iparos iram iramodik iramlás
iránt iránti irány irányít iránytű irányzat irat iratos irattár irgalom irgalmas irigy
irigyel irigység írisz irka irkál irt irtás irtózik irtózat ír írás írásos író íródik írói
íróasztal íródeák iroda irodalom irodalmi irónia ironikus iskola iskolai iskolás ismer
ismeret ismerős ismert ismertet ismétel ismét isteni isten istenség istálló iszap iszapos
iszik iszákos iszony iszonyú iszonyat iszonyod ital italos itat itató ittas itthon itt itteni
ítél ítélet ítélkez ív ível íves ívás íz ízek ízelítő ízes ízesít ízetlen ízlel ízület ízű
izé izél izgága izgalom izgalmas izgat izgatott izgő izgul izom izmos izzad izzadság
izzadtság izzaszt izzik izzó izzít
jácint jaj jajdul jajgat jajvesz jákó jámbor január járat járatlan járatos járda járkál
jármű járó járókelő járom jártas jártasság járul járulék jáspis játék játékos játszadoz
játszma játszik játszótér játszó jávor jávorszarv java javas javasol javaslat javít
javítás javító javul javulás jázmin jég jeges jegesed jéghegy jégpálya jégvirág jegy
jegyes jegyez jegyzet jegyzék jegyző jegyzőkönyv jel jeladás jelen jelenet jelenik
jelenleg jelenlét jelenség jelent jelentés jelentős jelez jelző jelzés jelképes jelkép
jellem jellemes jellemez jellemző jelmez jelmondat jelöl jelölt jelölés jeltelen jeles
jelesked jer jerke jézus jócskán jóga jog jogász jogi jogos jogosít jogosult jogszerű
jóhiszem jóindulat jókedv jókedvű jókor jókora jóképű jól jólét jóllakik jóllehet jólesik
jómagam jómódú jómodor jónás jóság jóságos jós jóslat jósol jótáll jótékony jótett józan
józanul józanít jövedelem jövevény jövő jövőbeli jövendő jövendöl jön jött jöttment
jubileum juh juhar juhász juhnyáj július június jut jutalék jutalom jutalmaz juttat
juttatás jutányos
kabala kabát kabátos kabin kacag kacagás kacaj kacér kacérkod kacsa kacsázik kacsint
kacska kacskarin kád kádár kadét kadarka kaffog kagyló kakaó kakas kakaskod kakukk
kakukkfű kalács kaland kalandor kalandos kalap kalapács kalapál kalapos kalauz kalauzol
kalász kalászos kaláka kalendár kaliba kalicka kalitka kalmár kalóriás kalóz kámfor
kamara kamasz kamaszod kamat kamatoz kaméleon kamera kamilla kamion kamra kamrás kanca
kancsal kancsó kandalló kandúr kánikula kanál kanalaz kánon kanta kantár kántál kántor
kanyar kanyargó kanyargós kanyarít kanyarod kanyarog kap kapa kapál kapar kaparász kapás
kapca kapkod káplán kápolna kapocs kapcsol kapcsolat kapó kapós kapor kaporszak káposzta
káprázat káprázik kápráztat kaptár kapu kapus kapuzat kár káros károsít kárpótol kárpit
kárpitos kar karaj karám karaván karácsony karbantar karcsú karcsúsít karcol karcolat
kard kardos kardozik karfa karika karikás karima karizma karja karol karó karóra karossz
karrier karton kartárs karvaly kas kasza kaszál kaszáló kaszás kaszinó kása kásás kaszt
kastély katlan katona katonai katonás katica katorna kavar kavargó kavarog kavics kavicsos
kazal kazán kazetta kábít kábító kábul kábulat kábult kávé kávéház kávés kávézik káosz
kárhozat kárhozik káromkod káromol kártya kártyázik kedd keddi kedv kedvel kedvelt kedvenc
kedves kedvesked kedvetlen kedvez kedvező kedvezmény kedvtelés kefe kefél kék kékes kékül
kel kelepce kelet keleti keletkez keleties kell kellék kellemes kellemetlen kelletlen
kellő kelme kelta keltető keltez kemence kemény keményed keményít kén kénes kényszer
kényszerít ken kender kenet keneget kenőcs kenyér kenyeres képes képesít képeslap képesség
képez kép képlet képmás képmutat képvisel képzel képzelet képzelg képzelőd képzés képzett
kér kéredzked kéreg kérges kérgesed kérelmez kérelem kérés kérész kérő kérődzik kérdez
kérdés kérdő kerék kerek kereked kerekít kerepel keret keretes keretez keres kereset
keresgél kereslet keresked kereszt keresztez keresztény kerít kerítés kert kertel kertész
kertészet keselyű kesereg keserű keserít keserűség keskeny kesztyű kész készít készítés
készlet készség készséges készsége készpénz készül készülék készült készülőd kés késel
késik késleked késő késői későbbi későn kétség kétséges kétségtelen két kétes kételked
kétely kétféle kétharmad kétkedik kétlábú kétoldalú kétszínű ketté kettő kettős kettőz
kevés kevesebb kevesell kevesel kever kevered keverék keverget keverő kéz kezes kezesked
kezel kezelés kezelő kézi kézikönyv kézipogg kézbesít kézfej kézilabda kézírás kézműves
kézzelfog kiabál kiad kiadás kiadó kiált kiáltás kiáltvány kiáll kiállít kiáltó kiárad
kiábránd kibékít kibékül kibic kibicel kibír kibont kibontak kibővít kibújik kicsi kicsiny
kicsinyel kicsinyít kicsit kicsúszik kidob kidolgoz kidől kidug kiég kielégít kiemel
kiemelked kies kiesik kieszik kifaggat kifárad kifáraszt kifejez kifejezés kifejlőd kifejt
kifér kifeszít kificam kifizet kifog kifogás kifogást kifolyik kifolyó kiforog kiforr
kifőz kifúj kifut kifürkész kigúnyol kigyúl kihagy kihajít kihajol kihajt kihal kihall
kihallgat kihangos kihasznál kihat kihelyez kihív kihívás kihívó kihord kihoz kihúz kihűl
kiindul kiinduló kiint kiír kiírás kiirt kiismer kiszáll kijár kijárat kijavít kijelent
kijelöl kijózanít kijön kijut kikap kikapcsol kikapós kikér kikerít kikerül kikészít
kikísér kiköt kikötő kiküld kilát kilátás kilátó kilép kilépés kilenc kilenced kilences
kilencven kilincs kilő kilök kimarad kimászik kimél kímél kímélet kíméletlen kimegy
kimenő kiment kimerít kimerül kimeszel kimond kimos kimozdul kimutat kín kínál kínálat
kínálgat kínlódik kínos kínoz kincs kincses kincstár kint kinti kinyílik kinyír kinyit
kinyom kinyomoz kinyújt kioktat kiold kiolt kiolvad kiolvas kiomlik kioszt kipipál
kipróbál kirabol kirak kirakat király királyi királynő kirándul kirepül kirívó kirúg
kis kisded kisebb kisebbség kiselőad kísér kíséret kísérlet kísért kísértet kísértés
kisétál kisfiú kishitű kisiparos kislány kismama kisujj kiszab kiszalad kiszáll kiszámít
kiszámol kiszed kiszel kiszolgál kiszorít kiszól kiszúr kisül kitágít kitakar kitalál
kitanít kitanul kitapos kitár kitart kitartás kitartó kitárul kiteljes kitér kiterjed
kiterjeszt kitervel kitesz kitép kitilt kitol kitör kitörik kitöröl kitűnik kitüntet
kitűz kiugrik kiül kiürít kiürül kiüt kivág kíván kívánalom kívánatos kíváncsi kívánság
kiválaszt kiválik kiváló kivált kiváltkép kiván kivár kiver kivesz kivet kivezet kívül
kívüláll kívüli kizár kizárólag kizökken kizsákmán klakk klán klarinét klasszik kliens
klíma klinika klór klub kóbor kóborol kobak kobold koca kóc kócos kocog kocsi kocsis
kocsma kocsmáros kocsonya kocka kockás kockázat kockáztat kód kódex kódol kódis kókad
kókusz kolbász kolera kolléga kolomp kolostor kolónia koma komál komédia komisz komló
komoly komolyod komor komornyik komp kompasz kompjúter kompót komprom komorodik konc
koncentr koncepci koncert kondás kondér kondul konfetti konflikt kong kongó konok konokul
konrád kontakt kontár kontúr konty konvoj konyha konyhai konyít konzerv kopár kopasz
kopaszod kopik kopog kopogtat koporsó koppan koppint kopó kópé kor korai korán korány
kór kóros kórház kórus korall koránkel korbács korbácsol korcs korcsolya kordé kordon
kordbárs korfa korhad korhatár korlát korlátlan korlátolt kormánymű kormány kormányoz
kormányos kormos kornis korom korona koronáz koronás korong korpa korpás korsó korszak
korszerű kortárs korty kortyol korzó kos kosár kosaras koslat kosz koszos koszorú koszorúz
kotta kottáz kovács kovácsol kovász kovászos kóró kő kövek köves kövez kövezet köb
köbcenti köbös köd ködös ködösít ködmön köhög köhint kökény kölcsön kölcsönöz kölcsönös
köles költ költemény költés költészet költői költő költözik költöztet költség költséges
kölyök kömény köménymag könny könnyed könnyelmű könnyen könnyes könnyez könnyít könnyű
könyök könyököl könyörög könyörül könyv könyvel könyves könyvtár köp köpeny köpönyeg
köpköd köpül köpű kör köre körbe körít körítés körkörös környék környezet köröz körözés
körte körtefa körül körülbel körülír körülmény körvonal körzet körzeti kőris kőrisfa
köszön köszönet köszönt köszöntő köszvény köszméte köt kötél kötelék kötelez kötelező
kötény kötés kötet kötetlen kötő kötődés kötődik kötőszó kötöz kötözés kötött kötvény
követ követel követelés következ következm követő kövér kövéred kövület köz közben
közbenső közbeszéd közbirtok közeled közel közelgő közeli közelít közép közepes középső
középpont közérdek közérzet közgazd közhely közismert közjáték közjó közkincs közkézen
közleked közlemény közlés közlöny közmondás közöl közöny közönyös közös közösség központ
központi közre közrend község közszáj közt közte köztes köztudat közút közül közülük
közvetít közvetlen közvélem közviszony krákog krampusz kráter kreál kredenc krém krémes
kréta krízis krónika krónikus krumpli krumplis kuckó kudarc kugli kuka kukac kukacos
kukorica kukorékol kuksol kukucskál kulacs kulcs kulcsár kulcsos kulissza kultúra
kultúrált kun kunyhó kupa kupac kupak kupec kupica kuplé kupola kuporgat kuporog kúp
kúpos kurjant kurkász kurtít kurta kuruc kuruzsol kurva kuss kusza kuszál kutat kutatás
kutató kút kútágas kútgém kutya kutyafül kutyás kutyagol kutyálkod kuvasz kúszik kúszó
küld küldemény küldetés küldönc küldött küldöz küllő küllem külön különb különböz különbség
különít különleg különös különösen különség különc külső külsőség kültag külterül külügy
külváros külvilág küszköd küszöb küzd küzdelem küzdőtér kvíz
láb lábas lábatlan lábazat labda labdázik lábfej lábnyom lábon lábszár lábujj lábvíz
labirint labor lác láda ládika lagzi lágy lágyít lágyul lágyék lajbi lajstrom lajtorja
lak lakás lakat lakatol lakatos lakberend lakik lakhely lakó lakoma lakomáz lakos lakosság
lakozik lakk lakkoz lakkozás lakmusz lakodalom láma lámpa lámpás lámpaláz lámpafény
lánc láncos láncolat lándzsa láng lángol lángos lángész lankad lankadt lankás lant lantos
lány lányka lányos lányregén lap lapát lapátol lapít lapos lapoz lapozgat lapul lapály
láp lápos lápi lápvidék lárma lármás lármázik lárva lassan lassít lassú lassul lát látás
látható láthatár láthatóan látvány látványos látogat látogató látomás látó látókör
látószög látszat látszik látszólag latol latolgat láva lavina laza lazít lazul lazac
láz lázad lázadás lázadó lázas lázít lázong leány leányzó leányka lebeg lebegtet lebben
lebbencs lebecsül lebír leborul lebukik lecke leckéztet lecsap lecsatol lecseng lecsíp
lecsuk lecsüng ledér ledob ledől ledönt leég leejt leemel leereszt leereszked leér
leérkez leesik lefed lefegyver lefekszik lefest lefetyel lefog lefoglal lefogy lefordít
lefordul leforráz lefúj lefut lég légies légkör légpárna légtér légüres légzés légy
légycsapó leánykori lefarag leg legelő legel legelész legény legénység leghátsó leginkább
legjobb legkisebb legközel legmagas legnagy legújabb legutóbb legutolsó legyőz legyint
legyez legyező lehel lehelet lehet lehetetlen lehetőség lehetséges lehorgony lehord
lehoz lehúz lehűl lehűt leint leír leírás leíró lejárat lejár lejátszik lejegyez lejmol
lejt lejtés lejtő lejtős lejut lekap lekapcsol lekezel lekér lekerül lekészít lekicsin
leköt lekötöz leköszön leküzd lekvár lekváros lélek lélegzik lélegzet lélekben lélektan
lelemény lelenc lelet lelkes lelkesed lelkesít lelki lelkiism lelkész lelkű lemarad lemér
lemez lemezel lemezes lemond lemondás lemos lemozdul lemutat len lenge leng lengedez lengő
lengyel lencse lencsés lendít lendül lendület lenni lent lenti lény lényeg lényeges lényegt
leold leolt leolvad leolvas leomlik leönt lep lepedő lepel leplez leplezet lepke lepkés
lepusztul lép lépcső lépcsős lépdel lépés lépést lépeget lépett lepedék leragad lerak
lerakód leránt leráz lerepül leró lerohan lerombol leront les leselked lesben lesbenáll
lesi leskelőd lesújt lesüt lesz leszáll leszámít leszámol leszed leszid leszokik leszól
leszűr letagad letakar letapos letartóz letér letérdel letesz letép letépáz letilt letol
letompít letör letörik letöröl letörpül létra létrehoz létrejön lét létezik létezés létfont
létszám létszüks letud letűnik leugrik leül leültet leüt levág leválaszt leválik levált
levél levelez levélke leveles leves leveses levegő levegős lever levert levet levetkőz
levezet levisz levon levonás levonul lezár lezuhan lezüllik lezser liba libás libben
libeg libikóka licit licitál liga liget ligetes lik likvid lila lilás liliom liliomos
limlom limonádé linzer lipity líra lírai lista listáz liter liturgia ló lovak lovag
lovagias lovagol lovas lovarda lovász lóca lócák lobban lobog lobogó locsog locsol locska
lódít lódul lóerő lóg lógat lógázik logika logikus logó lóhere lohol lokal lokni lom
lomb lombos lombkoron lomha lompos lonc lópokróc lop lopakod lopás lopó lopódzik lopótök
lopva lord lóról lószőr lótusz lottó lóugrás lő lőfegyver lőpor lőrés lőszer lőtér lőtte
löbbent lök lökdös lökés löket lötty löttyed löttyint löveg lövell lövés lövész lövöldöz
lúg lúgos lúdtalp lúdtoll lugas luk lukas lukaszt lump lusta lustálkod lustaság lustul
luxus lyuk lyukas lyukaszt lyukad
macera maci mackó macska macskakő macskás madár madárdal madárijes madárka madarász
madzag maffia mag maga magabizt magán magánélet magány magányos magánzó magára magas
magasít magaslat magasló magasod magasság magasztal magasztos magatart magától magával
magáz magázódik magkő mágnes mágneses mágus magva magvas magzat magyaráz magyarul magyar
mahagóni maholnap mai mafla majdnem majd majdan majális majom majmol major majoránna
máj májas május májusi makacs makacskod makaróni makett makk makkos makog makranc makrancos
makuka makulátl málé málés malac malackod malária maláj málha málna málnás malom malomkő
malter mama mami mamlasz mamut mandátum mandolin mandula mandulás manézs mangalica mangó
mánia mániás mankó manna manó manőver mantilla mappa mar mara marad maradandó maradék
maradhat maradi maradt marakodik marás marcon marcona marék marha marhahús marhaság mari
március máris marka markáns markol markolat markoló markos maró marok maroknyi maros
márpedig mars marsall martalóc márt mártás mártír mártogat márvány márványos más mása
másod másodfok második másodperc másfél másik másként máskor máskülön másnap másnapi
második mások másol másolat másoló mással másutt mászik mászkál masina masírozik masni
maszk massza masszázs masszív maszat maszatol mátka mátkapár mátkás matat matéria matrac
matróz matt matyó mazsola máz mázas mázol mázsa mázsás mecénás meccs meccsel mécs mécses
mécsvilág medál meddő medence meder meditál médium medve medvebocs megad megadó megakad
megáll megállap megállít megálló megáld megalkot megalkuv megaláz megálmod megbán megbánt
megbíz megbízás megbízat megbízó megbízhat megbocsát megboldog megbomlik megbont megborz
megbújik megbukik megbüntet megcsal megcsap megcsend megcsinál megcsíp megcsodál megcsókol
megdagad megdicsér megdob megdöbben megdől megdönt megdörgöl megég megegyez megéget megél
megeléged megelőz megemel megemészt megemlít megenged megépít megér megérdem megérez
megérik megérint megérkez megért megértés megértő megered megerőlt megerősít megesik
megesküsz megeszik megetet megfagy megfárad megfarag megfázik megfedd megfegyv megfékez
megfeksz megfér megfeszít megfest megfésül megfiatal megfigyel megfizet megfog megfogad
megfoghat megfogyat megfojt megfon megfontol megfordít megfordul megforgat megfoszt megfő
megfőz megfúj megfúr megfutam megfütyül meggátol meggy meggyes meggondol meggyógy meggyőz
meggyújt meggyűl meggyűlöl meggyűr meghagy meghajlik meghajlít meghajol meghajt meghal
meghalad meghálál meghall meghallgat meghalt meghány megharap megharagsz meghat megható
meghatár megházas meghegeszt meghemper meghibás meghideg meghint meghírdet meghitt meghív
meghívás meghívó meghízik meghódít meghódol meghonosít meghord meghossz meghoz meghőkölt
meghűl meghunyás meghúz megidéz megígér megijed megijeszt megillet megillik megindul
megingat megint megintéz megír megismer megismét megiszik megítél megizzad megjár megjavít
megjavul megjátszik megjegyez megjel megjelen megjelent megjelöl megjósol megjön megjött
megjutalm megkap megkapar megkapaszk megkapó megkárosít megkedvel megkékül megkel megkémlel
megken megkér megkérdez megkeres megkerít megkerül megkésik megkésel megkészít megkezd
megkímél megkínál megkínoz megkísér megkísért megkíván megkockáz megkopik megkopogtat
megkoronáz megkönyör megköszön megköszönt megköt megkötöz megkövet megközelít megküld
megküzd meglát meglátás meglátogat meglátszik meglazít meglazul meglep meglepet meglepő
megles meglesz meglódul meglop meglő meglök meglöki megmarad megmar megmásít megmászik
megmeleg megmenek megmér megmérgez megmerít megmérkőz megmetsz megmond megmos megmosoly
megmozdul megmozgat megmutat megnagyob megnémul megnéz megnő megnősül megnövel megnyal
megnyer megnyerő megnyílik megnyír megnyit megnyitó megnyom megnyomor megnyugod megnyugsz
megnyugt megnyújt megnyúlik megnyúz megóv megokol megolajoz megold megoldás megolt megolvad
megolvas megomlik megöntöz megőriz megőröl megőrül megőszül megoszt megöl megölel megöreged
megpattan megperzsel megpihen megpillant megpirít megpirul megpuhít megpuhul megpukkad
megragad megrág megrak megrándul megránt megráz megrázó megrecseg megreked megremeg
megrendel megrendít megrendül megreped megrémít megrémül megretten megrezzen megriad
megriadt megríkat megritkul megrogy megrohan megrohamoz megromlik megrongál megront
megrövidít megrugdos megrúg megsápad megsárgul megsavany megsajnál megsebez megsejt
megsért megsértőd megsemmis megsiet megsimít megsimogat megsirat megskalp megsokall
megsokal megsokasod megszabad megszab megszaggat megszagol megszakad megszakít megszáll
megszállott megszámít megszámol megszán megszárad megszárít megszed megszeg megszégyen
megszelíd megszemlél megszentel megszeppen megszeret megszerez megszerkeszt megszervez
megszid megszív megszokik megszokott megszólal megszólít megszomor megszökik megszór
megszorít megszorul megszöktet megszól megszűnik megszüntet megszület megszül megsül
megsürget megsűrűs megsüt megtakarít megtalál megtámad megtámaszt megtanít megtanul
megtapad megtapaszt megtapint megtapos megtapsol megtart megtartóz megtárgyal megtér
megterem megteremt megterhel megterít megtervez megtéved megtéveszt megtép megtérít
megtesz megtetszik megtéboly megtilt megtisztel megtisztít megtisztul megtold megtorol
megtorpan megtölt megtöm megtör megtörik megtöröl megtört megtörténik megtud megtudakol
megtűr megugrik megújít megújul megújulás megún megundor megúszik megüt megütköz megüzen
megvádol megvág megválaszt megválik megvált megváltoz megvár megvarr megvasal megvásárol
megvéd megver megvesz megveszteg megveszeked megvet megvetés megvető megvilág megvillan
megvirrad megvisel megvizsgál megvon megvörösöd megzaboláz megzavar megzavarod megzörren
megzsendül megzúz méh méhek méhész méhészet méhkas méhkaptár méhraj méla mélabú mélabús
mélázik meleg meleged melegít melegítő melegség mell mellék mellékel mellékes melléknév
mellény mellébesz melléfog mellélő mellett melletti mellő mellőz méltán méltányol méltányos
méltat méltatlan méltó méltóság méltóságos mély mélyed mélyedés mélyen mélyít mélység
mélyül memória mén ménes menet menetel menetes menetrend menhely mennyezet menő menőben
ment mente mentő mentes mentesít mentesül mentés mentőöv mentség mentol menny mennydörög
mennyei mennyiség mennyország menü mer mered meredek meredély mereng merengés merengő
merész merészel merészség merít merítés merítő merő merőben merőkanál merőleges merül
merülés mér mérce méreg mérges mérgez mérgező mérkőzés mérkőzik mérleg mérlegel mérnök
mérő mérőszalag mérték mértéklet mértéktel mérés méret méretes mérsékel mérsékelt mese
mesebeli mesél mesélő mesés messze messzire messzi mester mesterien mesterked mestermű
mesterség mesterség mész meszel meszes mészáros mészárlás metél metélt metró metsz metszés
metszet metsző mez mezítláb mező mezőgazd mezős mezőség mezsgye méz mézes mézeskal mézesmáz
miatt micsoda miért míg milyen millió milliárd mimika mind minden mindenki mindennap
mindennapi mindenütt mindegy mindegyik mindenféle mindenhol mindenkor mindenütt mindig
mindjárt mindkét mindkettő mindnyáj mindössze mindvégig minél miniszter minimum minket
mint minta mintás mintáz mintha mintegy mínusz minőség minőségi minősít mióta mirigy
mirtusz mise miséz misztikus misztérium mit mű műanyag műbőr műdal műemlék műfaj műfogsor
műhely műhold működés működik működtet műkincs műsor műszaki műszer műt műtét műtő művel
művelés művelt műveltség művész művészet művészi művirág mocsár mocsaras mocsok mocskos
mocskol mocorog mód módos módosít módosul módszer módszeres módozat mogyoró mogyorós
moha mohás mohó mohóság móka mókás mókázik mókus molnár moly molyos monda mondás mondat
mondóka mondvacsin monitor monológ monostor montázs mór moraj morajlik morál morális mord
mordul morcos morfondír morgás morgolód morog morzsa morzsál morzsol morzsolód mos mosakod
mosás mosdó mosdik moslék mosó mosoda mosogat mosoly mosolyog mosolygós most mostani
mostanában mostanra mostanig mostoha motívum motivál motor motoros motorozik motoz motring
motyog mozaik mozdít mozdul mozdulat mozdulatlan mozgalom mozgalmas mozgás mozgat mozgékony
mozgó mozog mozdony mozi mozizik múlandó múlás múlik múlt múltbeli múltkori múmia munka
munkál munkálat munkálkod munkás munkásság munkahely munkaidő munkanap munkatárs munkátlan
murva muskotály must mustár mustra mustrál muszáj mutat mutatás mutató mutatós mutatvány
mutogat múzeum
nadály nád nádas nádor nagy nagybácsi nagyapa nagyanya nagymama nagypapa nagyfokú nagyít
nagyító nagyképű nagylelkű nagymérvű nagyobb nagyobbít nagyol nagyravágy nagyrészt nagyság
nagyságos nagyszerű nagyszülő nagytestű nagyüzem nagyvilág nahát naiv naivitás nála nálad
nálam náluk nálunk nap napfény napfényes napirend napi napilap napja napjában napkelet
napkelte napkelt napközben naplemente napló napnyugat napos napozik napóra nappal nappali
napraforgó napsugár napsütés napsütötte napszemüv naptár naptej napvilág narancs narancsos
nárcisz narkózis nátha náthás nász nászút násznép négy négyes negyed negyedik négyzet negyven
nehéz nehezebb nehezedik nehezék nehezít neheztel nehézked nehézkes nehézség néha néhány
néhai néhol neked nekem neki nekik nekünk nekibuzdul nekidől nekiindul nekilát nekimegy
nekitámasz nekiugrik nekivág nélkül nélkülöz nélkülözhet néma némán némaság némely némelyik
nemes nemesít nemesség nemesül nemez nemi nemkülön nemrég nemtelen nemzedék nemzet nemzeti
nemzetis nemzetköz nemzetség nemző nép népes népesed népesít népesség népi népies néprajz
néprajzi népszerű néptelen népviselet népdal népmese népzene néni néró név nevek névelő
névadó nevel nevelés nevelked nevelő neves nevesincs nevesít nevet nevetés nevetgél nevetség
nevez nevezet nevezetes nevező névjegy névnap névsor névtelen névtelenség néz nézelőd nézés
nézet néző nézőke nézőpont nézőtér nincs nincstelen nikkel nimfa nitrit noha nomád norma
normális nos nosza noszogat nosztalgia nóta nótás nótázik november nő női nőies nőiesség
nőnemű nős nősül nőstény nőszirm nőszőfű nőttön nővér növeked növekszik növel növelés
növendék növény növényi növényzet növeszt növés nyáj nyájas nyájasság nyak nyakatekert
nyakas nyakigláb nyaklánc nyakleves nyakörv nyakpánt nyakú nyál nyálas nyálaz nyálka nyal
nyaláb nyalakod nyalánkság nyalogat nyalt nyár nyárfa nyári nyárias nyaral nyaralás nyaraló
nyárs nyársal nyavalya nyavalyás nyavalyog nyávog nyekereg nyekken nyel nyeldekel nyelés
nyelős nyelv nyelves nyelvész nyelvi nyelvtan nyelvtanul nyelvű nyél nyelű nyer nyereg
nyergel nyerés nyerészked nyeremény nyereség nyerít nyers nyersanyag nyerseség nyertes
nyertest nyest nyílik nyíl nyilallik nyilaz nyílás nyílt nyíltan nyilván nyilvánít
nyilvános nyilvántart nyír nyírás nyírfa nyírfaág nyíró nyirkos nyisszant nyit nyitány
nyitás nyitó nyitott nyitva nyív nyivákol nyolc nyolcad nyolcadik nyolcas nyolcvan nyom
nyomás nyomat nyomaték nyomatékos nyomda nyomdász nyomdok nyomkod nyomó nyomódik nyomor
nyomorék nyomorít nyomorog nyomorult nyomorúság nyomoz nyomozás nyomozó nyomtat nyomtatás
nyomtatvány nyomtalan nyomul nyoszolya nyög nyögés nyögdécsel nyöszörg nyújt nyújtás nyújtó
nyújtózik nyúl nyulas nyúlánk nyúlik nyúlszívű nyúlós nyugalom nyugdíj nyugdíjas nyugat
nyugati nyugodtan nyugodt nyugszik nyugtalan nyugtalank nyugtat nyugtató nyugtáz nyugvó
nyűg nyűgös nyűgöz nyűtt nyűvődik nyúz nyúzó nyüzsög nyüzsgés nyüzsgő
ó óbégat óbor óceán ócska ócskás oda odaad odaadás odaadó odabent odacsal odadob odafent
odahaza odahív odahoz odahúz odaítél odajut odakap odaki odakint odalent odalesz odamegy
odamond odanéz odarak odaszól odatart odatesz odatol odébb odú odvas óhaj óhajt óhajtás ok
oka okád okoz okozat okos okosít okoskod okosság okosságok okosságot okosodik okostojás
okozott okkal oktalan oktat oktatás oktató október oktondi okult okul okulás okvetlen
okvetetlen olaj olajos olajoz olajfa olajbogyó olajkút olajfest olajzöld olasz olaszos
olcsó olcsón olcsóság old oldal oldalág oldalaz oldali oldalsó oldalt oldás oldat oldódik
oldószer oldott oldoz olív olíva olt oltalom oltalmaz oltár oltás oltó oltóanyag olvad
olvadás olvadék olvadó olvas olvasás olvasgat olvasmány olvasó olvaszt olvasztár ombudsman
omlás omladoz omlik omlós ómódi onnan onnét ont ópium opál opálos opálkő opera operett
operál optimista opció óra órai óramű óraműves órás óriás óriási orjaleves orkán ormán
ormány ormányos ormótlan orom oromzat orosz oroszlán orr orrhang orrlyuk orrmány orrú
orsó orsócsont ország országos országút országgyűl orv orvul orvos orvosi orvoslás orvosol
orvosság orvvadász ostoba ostobaság ostor ostoroz ostrom ostromol ostya oszlás oszlik
oszlop oszlopos oszlat oszt osztás osztalék osztály osztályoz osztozik osztozkod osztó
osztrák osztriga ótvar otthon otthoni otthonos otthonosság otromba ott ottani ottfelejt
otthagy ottmarad óv óvás óvatos óvatosság óvatlan óvintéz óvoda óvodai óvodás óvó óvóhely
óvónő óvszer ózon
öböl öblös öblít öblöget öcs öcsém öcskös ököl öklendez öklöz ökör ökrös ökrész ökumenik
öl ölbéli ölel ölelés ölelget ölelkez ölés öles ölt öltés öltöny öltözék öltözet öltözik
öltöző öltöztet ölyv ömleng ömlik ömleszt ön önálló önállós önámítás önbizalom önbecsül
önbírásk önérzet önérzetes önfejű önként önkéntes önkéntelen önkény önkényes önkormány
önkritika önmaga önmagát önmegtart önműködő önös önpusztít önrendelk önszánt önuralom
önvédelem önzetlen önző önt öntés öntet öntelt öntöz öntözés öntöző öntudat öntudatos
öntudatlan öntvény ördög ördögi ördöngös öreg öreged öreges öregít öregség öregszik
öregúr örök örökbe örökbead örökös örökösöd örököl öröklés öröklőd örökre örökzöld
örökké örökkéval öröm örömteli örömtelen örömhír örömünnep örül örvend örvendet örvendez
örvény örvénylik ösvény öt ötből ötféle ötkarika ötlet ötletes ötletel ötöd ötödik ötös
ötven öv övez övezet övsömör ő őr őrbódé őrhely őriz őrizet őrizked őrjöng őrködik őrlés
őrlődik őrmester őrnagy őrs őrség őrszem őrtáll őrtorony őrül őrület őrült őrültség ős
ősatya őserdő ősi ősiség őskor őskori őslény ősanya ősszülő ősz őszibarack őszi őszies
őszinte őszinteség őszül őz őzbak őzgida őzike őzsuta
paca pacal pacás pacni pacsi pacsirta pad padka padlás padló padlóz padmaly páfrány
pagoda pagony pah páhol páholy pajkos pajkosság pajta pajtás pajzs pajzán pajzsmir pákosztos
palack palackoz palacsint palánk palást palástol pala palatető paletta pálca pálcika
pálinka pálma pálmafa palota palotás pamacs pamut panama panasz panaszol panaszkod
panaszos páncél páncélos panda panel pánik pánikol pankrátor pannónia panoráma pantalló
pánt pántlika pántol pap papi papagáj papír papíros paplan papnövend papramorg paprika
paprikás papucs papucsos pár pára párás párázik páratlan párbaj párbajozik párduc párizsi
párkány párna párnás párnáz párol párolgás párolog páros párosít párosul párt pártatlan
párta pártfogol pártos pártol pártütő parázs parázslik parázsló parázna parabola parádé
parádés parádézik paradics parancs parancsol parancsnok parány parányi parázslás paripa
paritty parittya park parka parketta parkíroz parkol parkoló parkosít parlag parlagi
parlament paróka parókia paródiáz part partfal parti partizán partmenti parton parttalan
partvidék pasas passz passzív passzol pasztell pasztilla pasztőr pászka pásztáz pásztor
pásztori patak patakzik patakvíz patália patika patikus patina patinás patkány patkó patkól
patkós patolog pattan pattanás pattant pattog pattogtat patvar patyolat páva pávás pazar
pazarol pazarlás pazarló pázsit peca pecázik peches pecsenye pecsét pecsétel pecsétes
pedagóg pedál pedáloz pedáns pedig pedz pedzeget pehely pehelykön pék pékség péksütem
példa példák példás példátlan példány példáz példázat példabesz pelenka pelenkáz pelikán
pelyhes pempő pendely pendít pendül pénz pénzel pénzes pénzügy pénzügyi pénztár pénztáros
pénztelen pénzéhes péntek pénteki per perel peres peresked perc perceg percenkén percnyi
perec pereg peregel perem peremes pergamen perget perje perjés permet permetez persely
persze perszóna pertu perzsa perzsel perzselő pesztra pete petefészek petrezsely petróleum
petty pettyes pettyez pezseg pezsgés pezsgő pezsget piac piaci piacos pici piciny picike
picur picurka piff piha pihe piheg pihen pihenés pihenő pihentet pihés pikk pikkely
pikkelyes pikáns piknik piktor pilla pillangó pillanat pillant pillantás pillér pilóta
pince pincér pincészet pindur pinduri pingál pingvin pinka pinceszint pint pinty pintyőke
pipa pipál pipázik pipacs pipi pipiske pipogya piramis pirít pirítás pirítós pirók piros
pirosít piroslik pirosodik pirospozs pirul pirulás pirula piskóta pislog pislogás piszke
piszkál piszkálód piszok piszkos piszkít pisztoly pisztráng pitbull pite pitizik pitvar
pityereg pityke pityóka pityókás pitypang píz pizza placc plakát plakátol pláza pláne
planéta plántál plasztik platán platinás plató plebejus pletyka pletykál pletykás pléh
pléd plüss pókháló pók pókos pokol pokoli pokróc polc polgár polgári polgárság polip
polír políroz politika politikai politikus pollen pólya pólyás pólyáz póni póniló pont
pontos pontosan pontosít pontosság pontatlan pontoz pontozás ponty pontyos popsi por
poros poroz porzik porlad porlaszt porond porosz porózus porcelán porció pornó portya
portyázik portál portás portré pórus porzsák poshad poshadt poszt posztó posztol posta
postai postás postáz pót pótlás pótlék pótol pótolhat pótkerék pótkocsi pohár poharaz
poharas pohos póker pök pökhendi pöfékel pöffeszked pör pörget pörgettyű pörkölt pörköl
pörög pörgés pörgő pörsenés pösze pöszméte pötty pöttyös pöttyöz prágai praktika praktikus
prém prémes préda prédál prédikál prédikáci prémium prés présel présház prestízs príma
primadonna primer primér primőr prímás prímus princip prior próbál próba próbálkoz
próbálat próbatét probléma procedúra produkt profán professz profil profit program projekt
prológus promóció próza prózai próféta prófécia pruszlik prüszköl psziché pszichol
publikál publikus puccos pucc puding pudva pudvás puff puffad puffan puffog puha puhány
puhít puhul pukk pukkad pukkaszt pukkant puli pulóver pult pulya pulzus pulyka puma
pumpa pumpál puncs punk ponty punt púp púpos pupilla purdé puritán puska puskapor puskás
puskázik puszil puszi puszta pusztán pusztaság pusztít pusztítás pusztul pusztulás puti
putri puttony puttonyos püföl pünkösd pünkösdi püspök püspöki püspökség püffed püffedt
rab rabság rabszolga rabiga rablás rabló rabol raboskodik rác rács rácsos rácsoz radír
radíroz rádió rádiós rádiózik rafinált ragad ragadás ragadós ragály ragályos ragaszt
ragasztó rág rágás rágcsál rágcsáló rágó rágógumi rágódik ragoz ragozás ragu ragyog
ragyogás ragyogó rah raj rajong rajongás rajongó rajta rajt rajtol rajz rajzol rajzolat
rajzos rak rakás rakat rakéta raklap rakodás rakodik rakodó rakomány rakott rakpart
raktár raktároz raktáros rák rákos rákóczi rám ráma rámol randi randevú rang rangos
rangsor ráng rángat rángatóz ránt rántás rántott rántotta rapli raport raszta ravasz
ravaszdi ravaszkod ravaszság ravatal ravataloz ráz rázás rázódik rázogat rázós rázza
ráadás ráad rááll rábíz rábólint rábukkan rácáfol rácsap rácsodálk rádob rádöbben ráér
ráérő ráérős ráérez ráesik ráfázik ráfér ráfog ráfut rágondol rágyújt ráhagy ráhárít
ráhúz ráír rájár rájön rákanyarod rákap rákapcsol ráken rákérdez rákerül rákészül ráköt
rálát rálép rálel rámarad rámászik rámutat ránéz rányit rányom ráolvas ráönt rápirít
ráragaszt rárak ráront rásóz rászáll rászán rászokik rászól rászorít rászorul rátalál
rátámad rátámasz rátapint rátapos rátart rátarti rátermet rátesz rátér rátol rátör ráül
ráüt rávág rávesz rávet rávezet rávilágít reá reál reális reagál reakció realizál rebeg
rebben recseg recsegő recept redő redőny redős redőz redukál reflex reform refrén rega
regál rege regél regés reggel reggeli reggeliz regény regényes regiszter rég régen régebbi
régóta régész régészet régi régies régiség régimódi regöl rejt rejtek rejtekhely rejtély
rejtélyes rejteget rejtett rejtőzik rejtőzköd reked rekedtes rekedt rekesz rekeszt rekettye
rekord reklamál reklám rektor remeg remegés remek remekel remekmű remél remélhető remény
reményked reménytelen reménytel remete rém rémes rémálom rémít rémiszt rémisztő rémkép
rémül rémület rémült rend rendben rendes rendesen rendez rendezés rendezett rendező
rendezvény rendhagyó rendkívül rendőr rendőri rendőrség rendszer rendszerez rendszeres
rendszerint rendszertelen rendtelen rendül rendületlen rendület rendrakás renegát reng
rengés rengeteg reped repedés repedez repes repeszt repül repülés repülő repülőtér
repked répaföld répa répás repertoár replika riport riporter rés résel résen réses
rész részben részeg részeged részeges részegít részel részeltet részes részesed részesít
részleg részleges részlet részletes részletez részmunka részvény részvétel részvét
részvevő rest restell restelked reszel reszelék reszelő reszelős reszket reszketeg
retesz reteszel retek retorika retteg rettegés retten rettenet rettenetes rettent rettentő
retúr reuma rév révén révész révület révül rezeg rezgés rezzen rezzenést rezsi rezes
réz rézbőrű rézkarc rezidens riadó riad riadalom riadozik riadt riaszt riasztó riasztás
ribanc ribizli ribizke ribillió ricsaj ricsajoz ridikül rigmus rigó rigódal rigolya
rigolyás ríkat rikácsol rikít rikító rikkan rikkant rikkancs rím rímel rímelő rímes
ring ringat ringatózik ringlispíl ringyó ripacs ripakodik ripityára ritka ritkán ritkás
ritkít ritkul ritmus ritmikus rituálé rivális rivalizál rivall rizikó rizs rizses rí
robaj robajlik robban robbanás robbanékony robbant robot robotol robog robogó robusztus
rogy rogyadoz rogyás roham rohamoz rohan rohanás rohangál rohanó rohamos rokka rokkan
rokkant rokokó rokon rokoni rokonít rokonság rokonszenv rom romos rombol rombolás romboló
romlás romlik romlott román románc romantika romantikus rombusz roncsol roncs ronda
rondít rongál rongálás rongy rongyos rongyol ront rontás rop ropog ropogás ropogós ropogtat
ropi roppan roppant rost rostos rosta rostál rostély rostélyos rosseb rothad rothadás
rothadt rotunda rovar rovarász rovat rovatol ró róka rókalyuk rókabőr róla rólam rólad
róluk rólunk római rózsafa rózsa rózsák rózsás rózsaszín rózsabokor rög rögös rögvest
rögtön rögtönöz rögtönzés röhej röhejes röhög rökönyöd röpke röpít röpköd röpül röpülő
rőf rőt rőthajú rözse rőzse rövid rövidít rövidül rövidke rövidesen rövidség rőtsárga
rúg rúgás rugdal rugdos rugó rugózik rugalmas ruganyos ruha ruhás ruházat ruház rüh rühes
rühell rügy rügyezik rügyezés rükverc rüsztes rút rútít rútul
sáfár sáfárkodik sajgó sajog sajka sajnál sajnálat sajnálatos sajnálkoz sajt sajtos
sajtó sajtol sakál sakk sakkoz sakkozik sakkozó salak saláta salátás sál sálak saller
sámán sámándob sámli sánc sáncol sanda sandít sánta sántít sántikál sápad sápadt sápadoz
sápít sápkór sár sáros sároz sárga sárgás sárgul sárgít sárgarépa sárgaréz sárgarigó
sárkány sarj sarjad sarjadzik sarjú sark sarkal sarkall sarkantyú sarkalatos sarki sarkos
sarkú sarló sarlós sarlóz sarok saru sás sásos sátán sátáni sátor sátoroz sátoros satu
sav savas savanyú savanyít savanyod savanyúság savó seb sebes sebesít sebesül sebesült
sebesen sebesség sebez sebezhető sebtében sebtiben secpec séd segéd segédeszk segédkez
segédlet segély segélyez segít segítés segítő segítség segítőkész sehogy sehol sehova
sej sejdít sejt sejtelmes sejtelem sejtés sejtet sejtik sejtő sekély sekélyes selejt
selejtes selejtez selyem selymes selypít sem semleges semmi semmibe semmiféle semmilyen
semmire semmis semmiség semmisít semmisül semmittev szenátor senki senyved seper seprés
seprű seprűs sepru ser serceg serdül serdülő sereg seregel seregély seregszem serény
serényked serénység serkent serken serleg serpenyő sért sértés sértő sértődés sértődik
sértett sertés séta sétál sétány sétarepül sétáló sejtés sí síel síelés síelő sík síkság
síkos sikál sikár sikátor siker sikeres sikertelen sikerül siket siketít siketül sikít
sikítás siklik sikló siklózik sikoly sikolt sikoltoz sima simán simít simogat simogató
simul simulékony sín sínylődik sintér síp sípol sípszó sír sírás sírdogál sírós sírkő
sírhely sírbolt sírhalom sirály siránkoz sirat sirató siralom siralmas sisak sisakos
sistereg sistyeg sivatag sivatagi sivatagos sivr sivár sivalkod sivít sivítás só sós sóz
sózás sóbánya sótartó sóbálvány sóhaj sóhajt sóhajtás sóhajtoz sok soká sokáig sokan
sokat sokkal sokall sokasít sokasod sokaság sokféle sokrétű sokszor sokszoros sokszoroz
sokoldalú sólyom som somfordál somolyog sompolyg sommás sónak sonka sonkás sopánkod
sor sorakoz sorban sorba sorjázik sorol sorozat sorozatos sorrend sorompó soroz sors
sorsol sorsolás sorsjegy sorsford sorstárs sorvad sorvaszt sóska sötét sötéted sötétít
sötétség sötétzöld sör sörény sörényes sörfőzde söröző sörös sörte sörtés sőt sövény
spájz spárga spanyol spenót speciális spekulál spicc spicces spicli spion spirál spórol
sport sportol sportoló sportos sportág spray sprint spuri srác sróf stáb stáció stadion
staféta stangli start startol statikus statiszta státusz steg stég stepp sterilitás steril
stílus stílusos stóla stop stoppol strázsa strand strandol stressz stresszes stréber
strici strófa struktúra strúdlis stúdió stukkó suba subás sudár sugall sugallat sugár
sugaras sugárzik sugárzás sugárzó sugárút súg súgás súgó suhan suhanás suhanc suhog
suhogás suhint sujt sújt sújtás sújtó súly súlyos súlyosbít súlyosbod súlyosság súlypont
súlytalan súlyzó sumák sumákol sunyi sunyít suplikál surran surranó súrol súroló susog
susogás susogó suszter sut suta sutyorg suttyó suttyom suttog suttogás sül sülés sült
süldő süllyed süllyeszt sün süni sündisznó sünök sürget sürgetés sürgető sürgő sürgős
sürgölőd sürgöny sürgönyöz sűrű sűrűn sűrűség sűrít sűrűsöd süt sütés süti sütemény
sütő sütőpor sütöget süveg süvegel süvít süvölt süvöltő
szab szabás szabász szabad szabadon szabadít szabadul szabadság szabados szabadszáj
szabály szabályos szabályoz szabályzat szabó szabdal szabvány szag szagos szagol
szagolgat szaglás szaglász szagtalan száj szájak szájhős szájkosár szájpad szájról
szájíz szak szakács szakad szakadás szakadék szakadoz szakadt szakáll szakállas szakág
szakasz szakaszos szakember szakértő szakipari szakít szakítás szakma szakmai szakmány
szaknyelv szakszerű szaktárs szaktudás szál szálas szálka szálkás szalad szaladgál
szalámi szalag szalagos szalma szalonna szalon szalonka szalutál száll szállás szállít
szállítás szállító szálloda szállong szám száma számad számadó számlál számla számláz
számít számítás számító számítóg számjegy számkivet számol számolás számos számoz
számtalan számtan számtani száműz száműzet szán szánakoz szánalmas szánalom szándék
szándékos szándékoz szánkó szánkózik szánt szántás szántó szántóföld szántszánd szaporít
szaporod szapora szaporáz szapu szár száras szárad száradás száraz szárazföld szárazság
szárít szárító szárny szárnyal szárnyas szárnyék szarv szarvas szarvask szarvasb szarvasg
szarvasm szász szatír szatíra szatócs szatyor száz század századi százados százas
százalék százszor százszorsz szebben szed szedés szedeget szeder szedres szeg szegély
szegélyez szegény szegényed szegényes szegényít szegénység szegecs szegecsel szegel
szegfű szegfűszeg szeglet szegletes szegényke szegetlen szegődik szék székely székelyf
székhely széksor szekér szekerez szekrény szekta szektor szekundál szekál szél szelek
szeles szélcsend szélhámos széljegy szélmalom szélső szélsőség szélvész szélrózsa
szélvédő szel szelence szelet szeletel szelíd szelídít szelídül szelídség szellő szellős
szellőz szellőztet szem szemes szemben szembe szembetűn szembesít szembesül szemcse
szemcsés személy személyes személyzet szemét szemetes szemével szemérem szemérmes
szemérmet szemfény szemhéj szemlél szemlélet szemle szemlátom szemmel szemnél szemölcs
szempilla szempillant szempont szemszög szemtanú szemüveg szemüveges szemű szén szénás
széna szénbánya szénpor szenes szenesed szenny szennyes szennyez szennyezés szenved
szenvedés szenvedély szenvedő szent szentel szentély szentjános szentség szentséges
szentül szép szépen szépít szépül szépség szépséges szépíró széppróza szeplő szeplős
szeptember szer szerb szerda szerdai szerel szerelés szerelő szerelék szerelem szerelmes
szerelmesk szerep szerepel szereplő szereposzt szerény szerényked szerénység szerencse
szerencsés szerencsétl szeretet szeret szeretetre szeretett szerető szeretője szeretkez
szerez szerzés szerzemény szerzett szerfölött széria szerkezet szerkezeti szerkeszt
szerkesztő szerszám szertartás szertelen szerteszét szerte szerteágaz szerv szerves
szervez szervezés szervezet szerzett szerzetes szerző szerződés szerződik szerzői szesz
szeszes szeszély szeszélyes szét szétágaz szétbont szétdob szétfut széthajt széthord
széthúz széthullik szétindul szétkap szétkürtöl szétmegy szétmorzsol szétnyílik szétnyit
szétnyom szétoszt szétrepül szétrombol szétszakad szétszakít szétszalad szétszáll szétszed
szétszór szétszóród széttár széttép széttör széttörik szétválaszt szétválik szétver
szétzúz szfinx szia szid szidalmaz szidalom szidás szigony szigor szigorít szigorú
szigorúság sziget szigetel szigetelés szigetelő szikár szikla sziklás szikra szikrázik
szikrázó szil szilfa szilaj szilánk szilánkos szilárd szilárdít szilárdul szilárdság
szilva szilvás szilveszt szimfónia szimpatik szimpátia szimbólum szimmetrik szín színes
színesít színtelen színtiszta színész színészet színészlét színház színházi színjáték
színlap színmű színpad színpadi színvonal színez színezék színező színlel színlelt
színtér színharm színhely színkép színész színesed színeződik szinonim szinusz szinte
szint szintén szintes szintez szipák szipirtyó szipka szipog szipolyoz sziporka sziporkáz
szippant sziréna szirénáz szirup szirt szirtes sziszeg sziszen szita szitál szitálás
szitakötő szitok szitkozód szituáció szív szíves szívesen szívesked szívesség szívós
szívósság szívtelen szívverés szívből szívás szívó szívószál szívroham szívszorít
szívügy szivacs szivacsos szivar szivaroz szivárvány szívélyes szívélyes szívfájdal
szívhez szívinfark szívizom szívjóság szívtipró szívtáj szívű szleng sznob szó szavak
szóba szóból szóbeszéd szócsata szócső szódás szóda szófaj szófogadó szófoszlány szóhasznál
szóhagyom szójáték szójegyzék szókereső szókincs szókép szókimond szóköz szól szólal
szólam szólás szólásmond szólít szólítás szóló szólózik szólóénekes szónok szónokol
szónoki szónoklat szóösszet szópárbaj szórag szór szórás szórakoz szórakozás szórakozott
szórakoztat szóró szóróanyag szórvány szórványos szórólap szósz szószos szószóló szótár
szótári szótlan szótlanul szótag szótagol szótő szótöredék szóvá szóváltás szövetség
szoba szobai szobabicik szobahőm szobaleány szobafestő szobor szobrász szobrászat szociális
szokás szokásos szokik szoktat szoknya szoknyás szolga szolgalelkű szolgaság szolgál
szolgálat szolgálatos szolgáló szolgálatk szolid szolidáris szomj szomjas szomjazik
szomjúság szomorít szomorú szomorúság szomszéd szomszédos szomszédság szonáta szonda
szondáz szonett szop szopik szoptat szoprán szórakozik szoros szorosan szorong szorongás
szorongat szorít szorítás szorító szorítkoz szorul szorulás szorult szoroz szorzás szorzat
szorzó sző szövés szövet szövetséges szövő szövőszék szöveg szövegel szöveges szövegez
szövegkörny szövevény szövevényes szőke szőkít szőkül szőke hajú szőlő szőlős szőlészet
szőlőmag szőlőtőke szőnyeg szőnyegez szőr szőrös szőrme szőrmés szőrtelen szőrszál szörny
szörnyed szörnyeteg szörnyű szörnyűség szörnyülköd szörp szörpöl szösz szöszöl szöszmötöl
szöszös szú szúr szúrás szúrós szurkál szurkálód szúnyog szubjektív szufla szuggerál
szultán szuma szundít szundikál szunnyad szuper szuperál szurkol szurkoló szurony szurok
szusz szuszog szűcs szűk szűkít szűkül szűkös szűkölköd szűkség szűkmarkú szül szülés
születés születik született szülő szülői szülők szülőföld szülőhely szülőváros szünet
szünetel szüneteltet szünetlen szüret szüretel szüreti szürke szürkés szürkül szürkület
szürkületi szűr szűrés szűrő szűrődik szűz szűzies szűziesen szűzesség
tabló tábla táblás táblázat tábor tábori táboroz táborozás tabula tabu táca tág tágas
tágít tágul tágulás tag tagad tagadás tagadó tagadólag taglal tagol tagolt tagozat tagozódik
tagság táj tájak tájék tájékoz tájékoztat tájkép tájképző tájol tájoló tájszó tájszólás
tájékoztató takács takar takarék takarékos takarít takarítás takarító takaró takaródzik
taknyos takony taktika taktikai taktikus taktus talál találat találékony találka találkozik
találkozás találkozó találmány találó találomra talaj talajvíz talán talány talányos talár
taliga talizmán talp talpal talpas talpfa talpnyaló táltos támad támadás támadó támadhat
támasz támaszt támaszkod támaszték támolyog támogat támogatás támogató tan tanács tanácsad
tanácsos tanácsol tanácskoz tanácstalan tanár tanári tanárnő tananyag tanárúr tanév tanfolyam
tanít tanítás tanító tanítvány tanóra tanterem tanterv tantárgy tanú tanúbizonyság tanúskod
tanúsít tanúsítvány tanul tanulás tanulékony tanulmány tanulmányoz tanuló tanulság
tanulságos tanult tanulatlanság tánc táncos táncol táncrend tangó tank tankol tankönyv
tanya tanyasi tanyázik tányér tányéros tapad tapadás tapadós tapasz tapaszt tapasztal
tapasztalat tapasztalt tapéta tapétáz tapint tapintás tapintat tapintatos tapintatlan
tapogatóz tapogat tapos taposó táplál táplálék táplálkoz tápláló taps tapsol tapsikol
táp tápszer tar tara taraj tarajos tár táras tárak tárkony tárca tárcsa tárgy tárgyal
tárgyalás tárgyaló tárgyi tárgyias tárgyilagos tárgytalan tarka tarkáz tarkó tarló tarlós
tarol tart tartalék tartalékol tartalmas tartalom tartály tartam tartás tartó tartózkod
tartóztat tartós tartósít tartósság tartomány tartozik tartozás tartozék tárul tárulkoz
társ társas társaság társadalom társadalmi társalog társalgás társalgó társasház társít
társtettes társul társulás tárhely tárna tárogató tárnics táska táskás tatár tát tátik
tátog tátong tátott táv távas tával távcső távirat távirány távíró távközlés távlat
távlati távol távoli távolít távolod távolság távolodik távozik távozás távollét tavaly
tavalyi tavasz tavaszi tavaszias tavak tavacska taxi taxizik tea teás teázik teáskanna
tegez tegeződik tégla téglás tégely teher teherautó teherbírás tehermentes tehén tehenes
tehetség tehetséges tehetségtelen tehet tehetetlen tehető tehetős tej tejes tejföl tejfölös
tejház tejkaram tejpor tejút tejüveg teke tekéz tekereg teker tekered tekercs tekercsel
tekervény tekint tekintet tekintetes tekintély tekintélyes tekintve tekinten teknő teknős
teknőc tékozol tékozló telik teli telis telek telel telelés telefonsz telefon telefonál
telegráf telep teleped telepes telepít település települ tél téli télies télapó télen
télvíz telhetetlen telít telített telítődik teljes teljesen teljesít teljesítés teljesítmény
teljesül teljesség tellér telő telve temet temetés temető temetkezik témakör téma tematika
templom templomi tempó tempóz tempós tenge tenger tengeri tengerész tengerpart tengerentúl
tengely tengelyes tengelyez tengődik tenisz teniszez teniszező tenyér tenyeres tenyész
tenyészt tenyésztés tenyészet teológia tép tépáz tépés tépked tépelődik tépőzár tepsi
tepsis tér terek térbeli térd térdel térdelő térdkalács terebély terebélyes terefere terem
teremtmény teremt teremtés teremtő teremőr terep terepasztal terepszín terepszemle térerő
térfogat térfél térít térítés térítő térítvény térkép térképész térköz térkő termel termelés
termelő termék termés természet természetes természeti termékeny terméketlen termet
termetes termő termőföld termőtalaj termőhely termosz terít terítés teríték terítő terjed
terjedelem terjedelmes terjeszt terjeszkedik terjesztés terjesztő térül terül terülés
terület területi térzene terv tervez tervezés tervezet tervező tervszerű test testes
testesség testi testület testőr testrész testtartás testvér testvéri testvériség testhez
testnevel testvérharc tészta tésztás tesz tevés téved tévedés tévedhet tévelyeg téves
téveszt téveszme tévhit tévút tévé tévézik tetem tetemes tetemre tét tétek tétel tételes
tétlen tétlenség tétova tétovázik tető tetőfedő tetőtér tetőz tetőzik tetőpont tett tettek
tettes tettekben tettre tettrekész tettet tettetés tettetett tetű tetves tetszelg tetszés
tetszetős tetszik tetszőleges tézis ti tibe tied tiéd tietek tigris tik tikmony tilalom
tilalmas tilinkó tilos tilt tiltakoz tiltakozás tiltás tiltott tímár timsó tincses tincs
tinédzser tinó tinta tintás tipik tipikus tipor tipp tippel tipródik tipródás tipp-topp
tirannus tiszt tiszta tisztán tisztaság tisztáz tisztázódik tiszteleg tisztelet tiszteletes
tisztel tisztelettel tiszteletlen tisztelt tisztesség tisztességes tiszti tisztít tisztítás
tisztító tisztogat tisztul tisztulás tisztviselő tisztás tisztább tiszteltet titán titok
titkos titkosít titokzatos titkol titkolódzik titkár titkárság titkárnő tíz tízes tized
tizedel tizedes tizedik tizen tízszer tízszeres tó tócsa tópart tóvidék több többé többek
többen többféle többlet többség többségi többször többszörös többnyire többi tőgy tőke
tőkés tőkesúly tőkevagyon től tőlem tőled tőle tőlük tőlünk tölcsér tölcséres tölgy
tölgyes tölgyfa tölgyfák tölt töltelék töltény töltés töltő töltődik töltöget töltött
töm tömeg tömeges töméntelen tömés tömít tömítés tömítő tömkeleg tömlő tömlöc tömör
tömörít tömörül tömött tömzsi töpörödik töpörtyű töpreng töprengés tör törés törékeny
töréses tördel tördelés tördelt töredék töredékes töredez töredelmes töreked törekszik
törekvés törekvő töretlen törik törleszked törleszt törlesztés törlő törlőkendő török
törökös töröl törölget törölköző törpe törpül törvény törvényes törvénytelen törvényhoz
törvénykez törvényszék törvénykönyv törzs törzses törzskönyv törzstag törzsvendég törzsökös
történel történések történés történet történelmi történeti történész történik történt
törtetés törtet törtető tövis tövises tőzeg tőzsde tőzsdei tradíció tragédia tragikus
trágár trágya trágyáz traktor traktoros trambulin transz tranzit trapéz trapp trappol
tréfa tréfál tréfálkoz tréfás trehány tréner tréning trend trendi trikó trilláz trió
tripla tripper trófea tróger trón trónol trónörökös trónus trópus trópusi trotty trubadúr
trucc truccol trükk trükkös trükköz tucat tucatnyi tud tudakol tudakoz tudás tudat
tudatos tudatosít tudatosság tudatlan tudatlanság tudattalan tudniillik tudomány tudományos
tudomás tudomásul tudor tudós tudósít tudósítás tudósító tudta tudtával tudva tudvalevő
túlad túladagol túlárad túlél túlélés túlélő túlerő túlérzékeny túlesik túlfeszít túlfűt
túlhajszol túlhajt túlharsog túlkapás túlkiabál túlkoros túllép túllő túlmegy túlméretez
túlmutat túlnő túlnyomó túlóra túlórázik túlpart túlreagál túlságos túlsó túlsúly túlsúlyos
túlszárnyal túlteljesít túlteng túltesz túltölt túlüt túlvilág túlvilági túlzó túloz túlzás
tulajdon tulajdonos tulajdonít tulajdonság tulipán tulipános tumor tündér tündéri tündérke
tündököl tündöklés tündöklő tünemény tüneményes tünet tüneti tűnik tűnés tüntet tüntetés
tüntető tünékeny túr túrás túrkál túrós túró túra túrázik túrázó turbán turbina turbó
turista turisztika turkál tusa tusakodik tusol tusolás tusoló tüsszent tüsszög tüstént
tuti tutyi tű tűk tűfok tűhegy tűpárna tűsarok tűszúrás tükör tükrös tükröz tükröződik
tücsök tüdő tüdőgyull tüdős tülök tülköl türelem türelmes türelmetlen türelmi tűr tűrés
tűrhetetlen tűrhető tűrőkép tüskés tüske tűz tüzek tüzes tüzesít tüzel tüzelés tüzelő
tűzhely tűzálló tűzcsap tűzfészek tűzhalál tűzijáték tűzkő tűzoltó tűzpiros tűzszünet
tűzvész tűzvonal tyúk tyúkeszű tyúkól tyúkszem
uborka uborkás udvar udvari udvarias udvariatlan udvarol udvarlás udvarló udvarház ugar
ugatás ugat ugatós ugrál ugrándoz ugrás ugrat ugratás ugrató ugrik ugró ugródeszka ugrókötél
ugyan ugyanaz ugyancsak ugyanezt ugyanígy ugyanilyen ugyanolyan ugyanakkor ugyanannyi
ugyanarra ugyanattól ugyanazért ugyanonnan ugyanott ugye ujj ujjak ujjatlan ujjas ujjong
ujjongás ujjperc ujjlenyomat ujjnyom ujjnyi új újabb újabban újdonat újdonság újdonsült
újít újítás újító újév újévi újhagyma újhullám újhold újkeletű újonc újonnan újra újrabesz
újraéled újragondol újrahaszn újrakezd újraköt újraolvas újratervez újság újságíró újságos
újszerű újszülött újtestam újvilág újul újulás ukász ultimátum ultrahang umbulda un unalom
unalmas unatkozik unalmasság undok undor undorít undorító undorodik unikum unió unoka
unokaöcs unokahúg unokatest untalan untat untig urak ural uralkodik uralkodás uralkodó
uralom uralma uras uraság uraskodik urasági úr úri úrias úriember úrinő úrnő úszás úszda
úszik úszkál úszó úszógumi úszómedenc úszómester úszósapka uszály uszít uszítás uszító
uszoda uszodai út utak útalap utal utalás utalvány utas utasít utasítás utazás utazgat
utazik utazó utazási útbavág útbaigaz utca utcai utcakő útelágaz útépítés útibeszám
úticél útikalauz útikönyv útiköltség útilevél útinapló útipoggyász útirány útitárs útiterv
útközben útlevél útmutatás útmutató utó utóbbi utód utóda utódlás utóélet utóíz utókor
utólag utólagos utoljára utolsó utómunka utónév utórezgés utószó utóvilág utópia utópikus
útőr útravaló útszakasz útszél útszéli úttalan úttest úttörő útvonal
üdít üdítés üdítő üdül üdülés üdülő üdv üdvös üdvöz üdvözít üdvözlet üdvözöl üdvözül
üget ügetés ügynök ügynökség ügy ügyel ügyelet ügyeletes ügyes ügyesen ügyesked ügyesség
ügyetlen ügyetlenség ügye ügyfél ügyfélsz ügyintéző ügyirat ügykezelő ügyködik ügyrend
ügyvéd ügyvédi ügyvitel ügyvezető űz űzés űző űzött ül ülés ülő ülőhely ülőke üldögél
üldöz üldözés üldöző üldözött üledék ülep üleped ültet ültetés ültetvény ültében ümög
ünnep ünnepel ünnepély ünnepélyes ünnepi ünnepies ünneplés ünneplő ünnepnap ürge ürít
ürítés ürítő üröm üres üresedik üresít üresség üreg üreges ürül ürülés űr űrhajó űrhajós
űrkutatás űrruha űrséta űrsikló üst üstök üstökös üszkös üszkösöd üsző üt ütés ütő ütődik
ütőer ütőér ütőképes ütőóra ütött ütődés ütem ütemes ütemez ütemezés ütlegel ütközet
ütközés ütközik ütköző ütőképes üveg üveges üvegez üvegfúvó üvegház üveggolyó üzen üzenet
üzenget üzér üzérked üzlet üzletel üzletes üzleti üzletág üzletember üzletfél üzletház
üzletkötő üzletvezető
vacak vacakol vacog vacsora vacsorázik vad vadak vadállat vadalma vadas vadász vadászat
vadászik vadászkutya vadászpil vadon vadóc vaddisznó vadkacsa vadkan vadliba vadmacska
vadrózsa vadság vadul vadonatúj vád vádol vádaskod vádló vádlott vádli vág vágány vágás
vágat vágó vágódeszka vágóhíd vágta vágtat vágtázik vágy vágyakoz vágyik vágyódik vajas
vaj vajaz vajda vajha vajmi vajon vajúdik vajúdás vak vakmerő vakond vakondtúr vakság
vakít vakító vakol vakolat vakolás vakul vakulás vakáció vakációz vakbuzgó vakcina vakfolt
vaklárma vakrepül vaksötét vakteszt vaktában vaktöltény vaku vakulásig vákum vákuum vala
valaha valahol valahogy valahogyan valahány valahova valaki valameddig valamennyi valamely
valamelyik valami valamiféle valamilyen valamikor valamire való valóban valódi valószínű
valóság valóságos valósít valósul valószínűleg válasz válaszol válaszfal válaszlevél
választ választás választék választékos választó választóvonal választmány válaszút válik
válás válóper válóok váltság vált váltás váltakoz váltig váltó váltogat változás változat
változatos változik változtat váladék váll vállak vállal vállalat vállalati vállalkoz
vállalkozás vállalkozó vállfa vállas vállpánt vállszélesség vállvetve vályog vályú vám
vámol vámos vámház vámmentes vámőr van vannak vándor vándorol vándorlás vándorló vándormad
vándorút vánkos vánszorog vár várakozik várakozás várakozó várat váratlan várható váró
váróterem várak várárok várfal várkapu várkisassz várnagy várrom vártorony város városi
városias városrész városháza városkép városközp városlakó várostrom várt várta varázs
varázslat varázslatos varázsló varázsol varázsszó varázsütés varjú varjak varangy varangyos
varr varrás varrat varroda varrógép varrónő varázserejű vas vasal vasalás vasaló vasárnap
vasárnapi vasas vasérc vasfogú vasgyúró vaskos vaskor vaskorlát vaskályha vaslemez vasmacska
vasmű vasút vasúti vasutas vastag vastagod vastagít vastagság vásár vásári vásárol vásárlás
vásárló vásártér vásárcsarn vásik vásott vászon vásznas vatta vattacukor váz vázlat vázlatos
vázol vázszerkezet váza vazallus védekezik védekezés védelem védelmez védelmező védelmi
véd védő védés védett védenc védjegy védnök védőbeszéd védőfelsz védőháló védőnő védőoltás
védőszent védőügyvéd védvonal vég végek vége végeláthat véges végestelen véghez véghezvisz
végig végigcsinál végigél végigjár végignéz végigolvas végigszalad végigvisz végkielég
végkimenet végleges véglegesít végleg véglény végösszeg végpont végre végrehajt végrehajtó
végrendelet végső végszó végtelen végtelenül végtelenség végül végvár végzet végzetes
végzés végzettség végződés végződik végző vegyes vegyész vegyészet vegyi vegyít vegyület
vegyszerek vegyszer vehemens vékony vékonyít vékonyka vékonyod vékonyság vél vélekedik
vélemény véleményez véletlen véletlenül véletlenszerű vélhető vélhetően vén vénás véna
vénember vénlány vénül vendég vendégesked vendéglátó vendéglő vendéglős vendégmunkás
vendégség vendégszoba vendégszerepel vendégszeret venni vér véres vérez vérzik vérzés
véraláfut véradás véradó vérbeli vérbő vérbűn vércsoport vérfagyaszt vérfürdő vérhas
vérkering vérkép vérnyomás vérontás vérpad vérplazma vérrokon vérség vérségi vérszegény
vérszomjas vért vértes vértanú vérmes vérmérséklet vérvétel vérvörös ver veréb verebek
verekedik verekedés verekedő verem veres vereség vereséges veretés veret veretes verejték
verejtékez vergődik vergődés veríték verítékez verődik verőér verőfény verőfényes vers
versek versel verselés verseng versengés verseny versenyez versenyző versenypálya versszak
verzió vesz vesződik vesződség veszély veszélyes veszélyeztet veszélytelen veszít vesztes
veszteség veszteséges veszt vesztegel veszteget veszteglés vesztés vesztőhely veszekedik
veszekedés veszekedős veszett veszettség vesztére vesztegetés veszélyhelyzet vet vetél
vetélés vetélkedik vetélkedés vetélkedő vetemény veteményes vetés vetési vetésforgó vetet
vetít vetítés vetítő vetkőzik vetkőztet vető vetőmag vetőd vetődik vetül vetület vét vétek
vétkezik vétkes vétlen vétel vételi vételár vétó vétóz veterán vezekel vezeklés vezér vezérel
vezérelv vezérkar vezérlés vezérlő vezérmű vezérfonal vezérszónok vezet vezetés vezető
vezetői vezetőség vezeték vezetékes vezetéknév vevő vevőkör vevőszolg vica vice vicc
viccel viccelőd vicces vidám vidáman vidámság vidámít vidámpark vidék vidéki vidékies
vidít vidor vidra vidul vigad vigadoz vigalom vigasz vigasztal vigasztalás vigasztalan
vigéc vigilia vigyáz vigyázás vigyázat vigyázó vigyázatlan vigyor vigyorog vihar viharos
viharzik viharvert vihog vihogás vikend világi világ világít világítás világító világkép
világhírű világháború világos világosan világosít világosod világosság világörökség
világrész világszám világszerte világtáj világtalan világűr világegyet világszínvonal
villa villás villám villámlás villámlik villámcsapás villámgyors villan villanás villanó
villany villanyégő villanykörte villanyóra villanypászt villanyszer villanytűzh villog
villogás villogó villong villongás vinkli viola violinkulcs vircsaft virág virágos virágzik
virágzás virágágyás virágbolt virágcsokor virágcserép virágkarnevál virágpor virágszál
virágszirom virágvasárn virágzó virgonc virít virrad virradat virradó virraszt virrasztás
virtuális virtuóz virtus vírus vírushord visel viselés viselet viselkedik viselkedés viselős
viseltetik visít visítás visítoz visz viszály viszálykod viszket viszketeg viszketés
viszont viszontagság viszonteladó viszontlátás viszony viszonyít viszonyítás viszonyul
viszonyulás viszonoz viszonzás viszonzatlan vissza visszaad visszaáll visszaállít visszabeszél
visszacsatol visszacseng visszacsinál visszadob visszadől visszaél visszaélés visszaemlékez
visszaér visszaérkez visszaesik visszafizet visszafog visszafogott visszafordít visszafordul
visszafut visszahajlik visszahajol visszahajt visszahall visszahang visszahangzik visszahat
visszahív visszahőköl visszahoz visszahúz visszahúzódik visszaint visszaír visszajár
visszajelzés visszajön visszajut visszakap visszakér visszakerül visszakíván visszakozik
visszaküld visszalép visszamászik visszamegy visszamond visszanéz visszanyer visszaolvas
visszapattan visszapillant visszapótol visszarak visszaránt visszarepül visszariad visszarúg
visszasiet visszaszáll visszaszámol visszaszed visszaszerez visszaszól visszaszorít visszaszorul
visszatart visszatér visszatérés visszatérít visszatesz visszatol visszatölt visszatükröz
visszaül visszaüt visszavág visszavágó visszavár visszaver visszavesz visszavet visszavezet
visszavisz visszavon visszavonás visszavonul visszavonulás visszhang visszhangos visszhangzik
viszkető vita vitás vitat vitatkozik vitatkozás vitázik vitázó vitathatatlan vitatható
vitel viteldíj vitéz vitézked vitézség vitorla vitorlás vitorlázik vitorlázás vitrin vív
vívás vívó vívódik vívódás víz vizek vizes vizesedik vizelet vizez vízálló vízáram
vízborít vízcsap vízcsepp vízér vízerőmű vízesés vízfesték vízfogyaszt vízgőz vízhólyag
vízi vízibicikli víziló vízilabdáz vízilovak vízmérő vízmű víznyomás vízóra vízóraáll
vízpart vízparti vízsugár vízszennyez vízszint vízszintes vízszűrő víztározó víztorony
víztükör vízvezeték vizel vizit vizitál vizsla vizslat vizsga vizsgázik vizsgáztat vizsgál
vizsgálat vizsgálódik vizsgálóbíró vodka vokal vokál voks voksol volán volt voltak volna
voltaképp voltál voltam voltunk volumen von vonal vonalas vonalaz vonalzó vonalkód vonás
vonat vonatos vonatoz vonatkozik vonatkoztat vonatkozó vonatkozás vonatjegy vonzó vonzalom
vonzás vonzerő vonzódik vonzódás vonó vonós vonóhorog vonósnégyes vonul vonulás vonultat
vő vőfély vőlegény völgy völgykatlan völgyi vörös vöröses vöröslik vörösödik vörösbor
vöröshagyma vöröskáposzta vöröskereszt vörösréz vödör vödrös vöcsök
zab zabál zabálás zabhegyez zabkása zabla zabláz zabos zabpehely zacc zafír zafírkék
zagyva zagyvál zagyvaság zaj zajos zajong zajongás zajlik zajtalan zaklat zaklatás zaklató
zaklatott zakó zakós zálog zálogház zálogos zálogjegy zamat zamatos zanza zanzásít zápor
záporeső záporozik zár zárak zárás zárda zárka zárkózott zárkózik zárlat zárlatos záró
záródik zárójel zárókő záróra zárószó zárszó zárt zártan zártság zárul zárvány zátony
zátonyos zavar zavarás zavargás zavaró zavarodik zavarodott zavaros zavart zavartalan zebu
zeller zene zenei zenél zenész zenekar zenekari zenemű zeneművész zeneszerző zeng zengés
zengzetes zenit zerge ziccer zihál zihálás zikkzakk zilál zilált ziliz zizeg zizegés zizi
zókon zokni zoknis zokog zokogás zombi zóna zongora zongorázik zongorista zongorás zord
zordon zöldség zöldséges zöld zöldell zöldes zöldfülű zöldhátú zöldít zöldül zöldövezet
zöldpaprika zöldtea zöme zömök zömében zönge zöngés zöngétlen zörej zörget zörgés zörög
zörren zörrent zöttyen zötyög zötykölőd zsába zsák zsákos zsákmány zsákmányol zsákutca
zsákvászon zsálya zsámoly zsarnok zsarnoki zsarnokság zsarol zsarolás zsaroló zsaru
zseb zsebes zsebel zsebkendő zseblámpa zsebpénz zsebszámol zsebtolvaj zselé zselés zsemle
zsemlés zsendice zsendül zseni zseniális zsenialitás zsibbad zsibbadás zsibbadt zsibong
zsibongás zsibongó zsibvásár zsiger zsigeri zsigerel zsilip zsilipel zsindely zsineg zsír
zsíros zsíroz zsírszegény zsírtalan zsiráf zsivaj zsivajog zsivány zsold zsoldos zsong
zsongás zsongít zsonglőr zsonglőrköd zsongó zsömlék zsömle zsúfol zsúfolt zsúfoltság zsúr
zsűri zsűrizik zsup zsúp zsúpfedeles zsúptető zsuppol zúdul zúg zúgás zúgó zúgolódik
zuhan zuhanás zuhany zuhanyozik zuhanyzó zuhatag züllés züllik züllött zülleszt zümzög
zümmög zümmögés zűr zűrös zűrzavar zűrzavaros zuzmó zuzmós zúz zúzás zúzalék zúza zúzmara
zúzmarás zúzódás zúzódik zúzott
`;

const INVARIANT_SET: Set<string> = new Set(
  FUNCTION_AND_INVARIANT_WORDS.trim()
    .split(/\s+/)
    .map((w) => w.trim().toLocaleLowerCase('hu-HU'))
    .filter((w) => w.length >= 3 && w.length <= 8),
);

const BASE_LEXICON_WORDS: Set<string> = new Set(
  `${RAW_HUNGARIAN_WORDS}\n${EKSZ_CORE_SUPPLEMENTS}\n${DICTIONARY_HU_WORDS}`
    .trim()
    .split(/\s+/)
    .map((w) => w.trim().toLocaleLowerCase('hu-HU'))
    .filter((w) => w.length >= 3 && w.length <= 8 && !INVARIANT_SET.has(w)),
);

export const HUNGARIAN_WORD_SET: Set<string> = new Set([
  ...BASE_LEXICON_WORDS,
  ...INVARIANT_SET,
  ...DIALECT_WORD_SET,
]);

export function addHungarianWord(word: string): void {
  const normalized = word.trim().toLocaleLowerCase('hu-HU');
  if (normalized.length >= 3 && normalized.length <= 8) {
    HUNGARIAN_WORD_SET.add(normalized);
  }
}

// Bővített magyar ragozási és képzőszabályok ellenőrzött magyar szótövekre (ÉKsz. alapokon)
const HUNGARIAN_SUFFIXES = [
  'ból', 'ből', 'ról', 'ről', 'tól', 'től', 'nak', 'nek', 'ban', 'ben',
  'val', 'vel', 'hoz', 'hez', 'höz', 'ért', 'ként', 'kor', 'nál', 'nél',
  'ság', 'ség', 'nyi', 'hat', 'het', 'gat', 'get', 'tat', 'tet',
  'unk', 'ünk', 'tok', 'tek', 'tök', 'juk', 'jük', 'ja', 'je',
  'okat', 'eket', 'ököt', 'akat', 'kat', 'ket', 'ban', 'ben',
  'om', 'em', 'öm', 'am', 'od', 'ed', 'öd', 'ad',
  'ok', 'ek', 'ök', 'ak', 'ot', 'et', 'öt', 'at', 'on', 'en', 'ön',
  'os', 'es', 'ös', 'as', 'ás', 'és', 'ba', 'be', 'ra', 're', 'ig', 'ul', 'ül',
  'ni', 'va', 've', 'tlan', 'tlen', 'atlan', 'etlen', 'ít',
  'k', 't', 'n', 's', 'i',
];

// Váltakozó és kétbetűs magyar szótövek (önállóan nem feltétlenül érvényesek, csak toldalékkal)
const INFLECTED_ONLY_STEMS = new Set([
  'fa', 'fő', 'hó', 'hő', 'jó', 'kő', 'ló', 'lő', 'nő', 'só', 'sző', 'tó', 'tő', 'bő', 'fű', 'tű', 'mű',
  'lov', 'köv', 'füv', 'tav', 'hav', 'csöv', 'töv', 'darv', 'falv', 'bokr', 'ökr', 'ökl',
  'madar', 'kanal', 'kenyer', 'szeker', 'pohar', 'kezek', 'kez', 'viz', 'tüz', 'tükör', 'tükr',
  'jeg', 'nyar', 'tel', 'szel', 'nev', 'tev', 'vev', 'ev', 'iv', 'jöv', 'men', 'tev',
  'egér', 'eger', 'szamár', 'szamar', 'tehén', 'tehen', 'veréb', 'vereb', 'kötél', 'kötel',
  'levél', 'level', 'fedél', 'fedel', 'kerék', 'kerek', 'derék', 'derek', 'fenék', 'fenek',
]);

function isValidInflectedBaseWord(normalized: string): boolean {
  for (const suffix of HUNGARIAN_SUFFIXES) {
    if (normalized.length > suffix.length + 1 && normalized.endsWith(suffix)) {
      const stem = normalized.slice(0, normalized.length - suffix.length);
      if (stem.length >= 3 && BASE_LEXICON_WORDS.has(stem)) {
        return true;
      }
      if (INFLECTED_ONLY_STEMS.has(stem)) {
        return true;
      }
      // Ékezetnyúlás tővégi a -> á, e -> é (pl. fa -> fák, kapa -> kapát, csata -> csaták, mese -> mesék)
      if (stem.endsWith('á')) {
        const shortA = `${stem.slice(0, -1)}a`;
        if ((shortA.length >= 3 && BASE_LEXICON_WORDS.has(shortA)) || INFLECTED_ONLY_STEMS.has(shortA)) {
          return true;
        }
      }
      if (stem.endsWith('é')) {
        const shortE = `${stem.slice(0, -1)}e`;
        if ((shortE.length >= 3 && BASE_LEXICON_WORDS.has(shortE)) || INFLECTED_ONLY_STEMS.has(shortE)) {
          return true;
        }
      }
    }
  }
  return false;
}

function getCharCounts(word: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const ch of word.toLocaleLowerCase('hu-HU')) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  return counts;
}

export function canFormWordFromRack(word: string, rackCounts: Map<string, number>): boolean {
  const need = new Map<string, number>();
  for (const ch of word.toLocaleLowerCase('hu-HU')) {
    const next = (need.get(ch) ?? 0) + 1;
    if (next > (rackCounts.get(ch) ?? 0)) {
      return false;
    }
    need.set(ch, next);
  }
  return true;
}

export function findPossibleWordsForAnchor(
  anchor: string,
  lexiconMode: LexiconMode = 'standard',
): string[] {
  const rackCounts = getCharCounts(anchor);
  const sourceSet = lexiconMode === 'dialect' ? DIALECT_WORD_SET : HUNGARIAN_WORD_SET;
  const found: string[] = [];
  for (const candidate of sourceSet) {
    if (candidate.length >= 3 && candidate.length <= anchor.length && canFormWordFromRack(candidate, rackCounts)) {
      found.push(candidate);
    }
  }
  found.sort((a, b) => b.length - a.length || a.localeCompare(b, 'hu-HU'));
  return found;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateRoundPuzzle(
  recentAnchors: string[] = [],
  lexiconMode: LexiconMode = 'standard',
): RoundPuzzle {
  const baseAnchors = lexiconMode === 'dialect' ? DIALECT_ANCHOR_WORDS_8 : ANCHOR_WORDS_8;
  const candidates = baseAnchors.filter((w) => !recentAnchors.includes(w));
  const pool = candidates.length > 0 ? candidates : baseAnchors;

  const minTargetCount = lexiconMode === 'dialect' ? 6 : 8;
  const shuffledPool = shuffleArray(pool);
  let chosenAnchor = shuffledPool[0];
  let possibleWords: string[] = [];

  for (const candidate of shuffledPool) {
    const words = findPossibleWordsForAnchor(candidate, lexiconMode);
    if (words.length >= minTargetCount) {
      chosenAnchor = candidate;
      possibleWords = words;
      break;
    }
    if (words.length > possibleWords.length) {
      chosenAnchor = candidate;
      possibleWords = words;
    }
  }

  const normalizedAnchor = chosenAnchor.toLocaleLowerCase('hu-HU');
  if (lexiconMode === 'standard') {
    HUNGARIAN_WORD_SET.add(normalizedAnchor);
  }
  if (!possibleWords.includes(normalizedAnchor)) {
    possibleWords = [normalizedAnchor, ...possibleWords];
  }

  const chars = Array.from(chosenAnchor.toLocaleUpperCase('hu-HU'));
  let scrambled = shuffleArray(chars);
  let attempts = 0;
  while (scrambled.join('') === chars.join('') && attempts < 10) {
    scrambled = shuffleArray(chars);
    attempts++;
  }

  const tiles: LetterTile[] = scrambled.map((ch, idx) => ({
    id: `tile-${idx}-${ch}-${Math.random().toString(36).slice(2, 6)}`,
    char: ch,
    points: getLetterPoints(ch),
  }));

  return {
    anchorWord: chosenAnchor.toLocaleUpperCase('hu-HU'),
    tiles,
    possibleWords,
    lexiconMode,
  };
}

export function isValidHungarianWord(
  word: string,
  lexiconMode: LexiconMode = 'standard',
): boolean {
  const normalized = word.trim().toLocaleLowerCase('hu-HU');
  if (normalized.length < 3 || normalized.length > 8) return false;
  if (lexiconMode === 'dialect') {
    return isValidDialectWord(normalized);
  }
  return HUNGARIAN_WORD_SET.has(normalized) || isValidInflectedBaseWord(normalized);
}

// Válogatott, közismert 6 betűs ÉKsz. célpontok a 6 betűs Szókitalálóhoz
const RAW_SIX_LETTER_STANDARD_TARGETS = `
abrosz ablakú ajándék akácfa alagút alkony állami almája angyal árnyék aratás asztal
bagoly bajnok bajusz balett bálvány barack barát barlang bárány bárson barna bátors
béka béke bélyeg beszéd betűző bicska bikája bivaly bóbita boglár bokros bolygó boróka
borsós bozóti bögrék böngész búcsúi bútor búzája bükkfa bűbájos
cáfolt cédrus cékla cimbora cipész cipője ciprus citrom csajka család csapda csatár
csavar csendes cserép cserje csésze csiga csikós csípős csodás csókol csomag csónak
csont csőrös csúcsa csukló csutka
dagály dajkál dallam darázs darvak dátuma délceg délibáb dereng deszka dézsa diadal
diófa díszes díszít divat doboza dohány dombos dongó dorong drágán dugasz dunna dübögő
ecetes ecset édesség égerfa égtája éjszak ékesít életmű életút élmény elölről emelked
emberi emlék enyhít építész épület erdei erdész erőmű erősít értelm érték érzelem
északi esernyő esküvő esővíz estély ezüst
fácán fagyos fahéja fáklya falato falusi fánkok faragó farkas fasor fazék fecske
fedél fehér fejes fekete fekvő felhős fémjel fenék fényes fénylő fenyő férfia festék
festő fészek fiatal fióka finom fizet fogoly fogadó folyik folyó fonál fontos forrás
forró főzelék főnök földes fúró fülke fürdő fürge füstös fűszer fűzfa
gabona galamb gallya garas gazda gazdag gépes gerezd gerinc gerle gidák gombás gondos
gonosz gólya gödör gömböc göndör görbe görög gubanc gulyás gyalog gyalu gyanta gyáros
gyász gyenge gyepes gyerek gyertya gyík gyilok gyomor gyopár gyors gyökér gyöngy győztes
habos hadfi hagyma hajnal hajós hajsza halász halott halvány hamvas hangos hangya
harang harcos harkály harmat hármas hársfa haszon határ hatás hattyú havas hazafi
hegedű hegyes helyes henger herceg hernyó hetven hetyke hibás hideg hímes híres hivatal
hóember hódít holdas holmi holnap homály homlok homok hónap hordó horgász hosszú hozam
hullám hurka húsvét
ibolya idegen időjár ifjú igazán ígéret illat illik imádó indul ingek intéz iparos
irány irigy írásos iroda iskola ismer iszap itthon italos ízlel izmos
jácint január járda járom jártas játék játszik jávor jeges jegyes jelző jeles jóság
juhar juhász július június jutalom
kabát kacag kacsa kagyló kakaó kakas kakukk kalács kaland kalap kalauz kalász kaliba
kalóz kamra kanca kandúr kanál kanyar kapás kapor kárpit karton kasza katlan katona
katica kavics kazal kazán kávés kedves kékes keleti kelme kemény kenyér képes képlet
kéreg kerék kerek keret kérés keres kertész keserű kesztyű kevés kígyó kímél kínál
kincs király kísér kíván kocka kocsi kókusz kolbász komor konok konyha kopár korán
korlát korom korsó kosár kotta kovács kóbor ködös kökény kölcsön köles költő könnyű
könyök könyv köpeny kőris körte körül köszön kötél kötés kötet közép közös kukac
kulcs kulacs kupec kupac kutya külső küszöb
lábas ládák lagzi lakás lakat lakoma lángos lankás lantos lapát lápos lárma lassú
látvány lávas lázas labda leány lebeg lecke lejtő lehel lélek lelkes lekvár lemez
lendül lépcső lépés lepke létra levél leves levegő liliom liget lista lovag lovas
lóhere lombok lomha lusta lyukas
macska madár magas magány magzat május makacs malac malom mandul manó marad marék
marha március máris markol márvány mászik másol mátka mázas meder medve meggy megye
méhész meleg mellék mélyen menet mentő meredek merész méreg mérleg mérnök merül mesél
mesés mester messze metsz mező mézes mocsár módos mogyoró mókás mókus mohás molnár
monda mondat moraj morog morzsa mosoly mostoha mozdul mozgó mozog munka munkás murva
mustár mutat műhely műsor művész
nadály nádas nagyobb napos nappal napsüt narancs nárcisz négyes nehéz nemes nemzet
népes nevel neves nevet nevez néző nézet nővér nyájas nyakas nyárfa nyári nyárs
nyávog nyelv nyereg nyers nyest nyílik nyírfa nyitott nyolc nyomat nyomor nyulak
nyugodt nyújt nyűgös
óriás óvatos ózon okos okoz olajos olasz oldal olcsó oltár olvad olvas omlik oroszl
orvos oszlik oszlop ostor ostya otthon óvoda öböl öblös ököl ökör ölel öltözik ömlik
önző öntöz ördög öreg örök öröm örül őriz őrült őszint ösvény ötlet ötös övezet
pacsir padka padlás páfrány pajta pajzs pálca pálma pánik papír paplan papucs pára
páros párol parázs paripa parkol parton pásztor patak pattan patkó páva pázsit pecsét
pehely példa percek perem perzsel pettyes pihen pilla pince pinty pipacs pirít piros
pislog piszok piték platán pókháló polc polgár pontos ponty poros porzik postás pótol
pohár pörög pörkölt préda próba pulóver puska puszta puttony püspök
rabló ragad ragoz rágó rajong rajzol rakás rakat randi rántás rázza rebeg recseg
reggel regény rémes rendes rendez rendőr rengés rejték rejtély répa repül repülő
részlet rétes rezeg ribizli rigó ritka robaj rohan rokka rokon rombol ronda ropog
rosta rovar rozsda róka rózsa rögös rövid rügyek
sajtos sakál salak saláta sápad sárga sarjú sarok sarló sátor savas sebes sebez
segít segéd selyem seprű sereg serény serleg sertés sétál síkos sivatag sóhaj sólyom
sorsok sörény sörös sötét sugár suhan suhog súlyos süldő süllyed sürget sürgős sűrű
sütő szabad szabó szagol szálak szállás számol szánkó szárny szarvas szárít száraz
szatócs század szegény szegély szeglet szegfű szekér szeles szellő szemes szemét
személy széna szépek szerep szerény szeret szerez szerda széria szigor szikra szikla
szilfa szilaj szilva szíves szívós színes szitál szita szobor szoba szokás szoknya
szomjas szomorú szomszéd szoros szorong szorul szósz szótár szőke szőlő szőnyeg
szörny szőrme szöveg szúnyog szünet szürke szüret szűrő szülő
tábla tábor tájak takar takaró talál talaj talány talpak támasz támad tanács tanár
tanít tanul tanya tányér tapad tapint tapsol taraj tárgy tarka tarkó tartály társak
táska tatár tavaly tavasz távol távlat teás tehén teher tejes tekint teker teknő
telik teljes telek templom tenger tenyér terek terem terít tervez testvér tetők
tetszik téved téves tégla tinta tiszta tisztás tizes több tőke tölgy töltés tömb
tömeg tömör tömlő töpreng törik török töröl törpe törvény törzs tövis trófea tudás
tudós tulipán túró tusol tükör tündér tűnik türelem tüske tüzes tűzhely tyúkok
udvar ugrál ugrik ujjak unoka unalom utasok utazik utcák utolsó újdonság újság úszik
üdvöz ügetés ügynök ügyes ügyfél ülés ültet ünnep ürge üröm üres üreges üstök ütés
ütemes üveges üzenet üzlet
vacog vacsora vadas vadász vadróz vágány vágás vágyak vajas vakond válasz vállal
vályú vándor város varázs varjú varrás vasal vasút vásár vászon vázlat védelem védő
véges végre végső végzet vékony vélemény vendég veréb verem vereség versek veszély
veszít vetés vetít vezető vezér vigasz vigyáz vihar világ világos villám villan
villa villog virág virrad visel viszket viszony vitorla vitázik vívó vizes vízpart
vizsga voksol volán vonal vonat vonó völgy vörös
zabál zajos zakó zaklat zálog zárt zápor zátony zsákok zsebek zsemle zsendül zsibong
zsineg zsiráf zsold zsongó zuhan zuhany zúzmara zuzmó zümzög zöldek zöldség zömök
zöngés zörög
`;

export const SIX_LETTER_STANDARD_TARGETS: string[] = Array.from(
  new Set(
    RAW_SIX_LETTER_STANDARD_TARGETS.trim()
      .split(/\s+/)
      .map((w) => w.trim().toLocaleLowerCase('hu-HU'))
      .filter((w) => w.length === 6 && /^[a-záéíóöőúüű]+$/.test(w) && HUNGARIAN_WORD_SET.has(w)),
  ),
);

export function pickSixLetterTarget(
  lexiconMode: LexiconMode = 'standard',
  recentTargets: string[] = [],
): string {
  const pool =
    lexiconMode === 'dialect' ? SIX_LETTER_DIALECT_TARGETS : SIX_LETTER_STANDARD_TARGETS;
  const fresh = pool.filter((w) => !recentTargets.includes(w));
  const active = fresh.length > 0 ? fresh : pool;
  return active[Math.floor(Math.random() * active.length)] ?? 'erdész';
}

export function isValidSixLetterGuess(
  word: string,
  lexiconMode: LexiconMode = 'standard',
): boolean {
  const normalized = word.trim().toLocaleLowerCase('hu-HU');
  if (normalized.length !== 6 || !/^[a-záéíóöőúüű]{6}$/.test(normalized)) {
    return false;
  }
  if (lexiconMode === 'dialect') {
    // Tájszó módban a megfejtés garantáltan tájszó, de a játékos köznyelvi 6 betűs
    // szavakkal is próbálkozhat betűk kizárására, hogy élvezetes maradjon a logikai játék.
    return isValidDialectWord(normalized) || isValidHungarianWord(normalized, 'standard');
  }
  return isValidHungarianWord(normalized, 'standard');
}

/**
 * Pontos kétlépcsős Wordle-értékelés ismétlődő betűk helyes kezelésével.
 */
export function evaluateWordleGuess(guess: string, target: string): WordleLetterState[] {
  const g = Array.from(guess.trim().toLocaleLowerCase('hu-HU'));
  const t = Array.from(target.trim().toLocaleLowerCase('hu-HU'));
  const result: WordleLetterState[] = new Array(t.length).fill('absent');
  const remaining = new Map<string, number>();

  // 1. lépés: pontos helyen lévő betűk (zöld)
  for (let i = 0; i < t.length; i++) {
    if (g[i] === t[i]) {
      result[i] = 'correct';
    } else {
      remaining.set(t[i], (remaining.get(t[i]) ?? 0) + 1);
    }
  }

  // 2. lépés: szerepel a szóban, de máshol (terrakotta)
  for (let i = 0; i < t.length; i++) {
    if (result[i] === 'correct') continue;
    const ch = g[i];
    const left = remaining.get(ch) ?? 0;
    if (left > 0) {
      result[i] = 'present';
      remaining.set(ch, left - 1);
    }
  }

  return result;
}

/**
 * 5 magyar betűjegyű (CS, DZ, DZS, GY, LY, NY, SZ, TY, ZS = 1 mező) köznyelvi célkészlet.
 */
export const FIVE_LETTER_STANDARD_TARGETS: string[] = Array.from(
  new Set(
    [
      ...RAW_SIX_LETTER_STANDARD_TARGETS.trim()
        .split(/\s+/)
        .map((w) => w.trim().toLocaleLowerCase('hu-HU')),
      ...Array.from(HUNGARIAN_WORD_SET),
    ].filter(
      (w) =>
        /^[a-záéíóöőúüű]+$/.test(w) &&
        HUNGARIAN_WORD_SET.has(w) &&
        tokenizeHungarianGraphemes(w).length === 5,
    ),
  ),
);

export function pickFiveLetterTarget(
  lexiconMode: LexiconMode = 'standard',
  recentTargets: string[] = [],
): string {
  const pool =
    lexiconMode === 'dialect' ? FIVE_LETTER_DIALECT_TARGETS : FIVE_LETTER_STANDARD_TARGETS;
  const fresh = pool.filter((w) => !recentTargets.includes(w));
  const active = fresh.length > 0 ? fresh : pool;
  return active[Math.floor(Math.random() * active.length)] ?? 'abrosz';
}

export function isValidFiveLetterGuess(
  wordOrTokens: string | string[],
  lexiconMode: LexiconMode = 'standard',
): boolean {
  const raw = Array.isArray(wordOrTokens) ? wordOrTokens.join('') : wordOrTokens;
  const normalized = raw.trim().toLocaleLowerCase('hu-HU');
  if (!/^[a-záéíóöőúüű]+$/.test(normalized)) {
    return false;
  }
  const tokens = Array.isArray(wordOrTokens)
    ? wordOrTokens.map((t) => t.toLocaleLowerCase('hu-HU'))
    : tokenizeHungarianGraphemes(normalized);
  if (tokens.length !== 5) {
    return false;
  }
  if (lexiconMode === 'dialect') {
    return isValidDialectWord(normalized) || isValidHungarianWord(normalized, 'standard');
  }
  return isValidHungarianWord(normalized, 'standard');
}

/**
 * Pontos kétlépcsős Wordle-értékelés magyar betűjegyekre (tokenekre).
 */
export function evaluateWordleTokens(
  guessTokens: string[],
  targetTokens: string[],
): WordleLetterState[] {
  const g = guessTokens.map((t) => t.toLocaleLowerCase('hu-HU'));
  const t = targetTokens.map((tk) => tk.toLocaleLowerCase('hu-HU'));
  const result: WordleLetterState[] = new Array(t.length).fill('absent');
  const remaining = new Map<string, number>();

  for (let i = 0; i < t.length; i++) {
    if (g[i] === t[i]) {
      result[i] = 'correct';
    } else {
      remaining.set(t[i], (remaining.get(t[i]) ?? 0) + 1);
    }
  }

  for (let i = 0; i < t.length; i++) {
    if (result[i] === 'correct') continue;
    const tk = g[i];
    const left = remaining.get(tk) ?? 0;
    if (left > 0) {
      result[i] = 'present';
      remaining.set(tk, left - 1);
    }
  }

  return result;
}


