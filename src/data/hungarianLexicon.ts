import type { DifficultyTier, LetterTile, RoundPuzzle } from '../types/game';
import { DICTIONARY_HU_WORDS } from './hungarianDictionaryData';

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

const INVARIANT_SET: Set<string> = new Set(
  FUNCTION_AND_INVARIANT_WORDS.trim()
    .split(/\s+/)
    .map((w) => w.trim().toLocaleLowerCase('hu-HU'))
    .filter((w) => w.length >= 3 && w.length <= 8),
);

const BASE_LEXICON_WORDS: Set<string> = new Set(
  `${RAW_HUNGARIAN_WORDS}\n${DICTIONARY_HU_WORDS}`
    .trim()
    .split(/\s+/)
    .map((w) => w.trim().toLocaleLowerCase('hu-HU'))
    .filter((w) => w.length >= 3 && w.length <= 8 && !INVARIANT_SET.has(w)),
);

export const HUNGARIAN_WORD_SET: Set<string> = new Set([
  ...BASE_LEXICON_WORDS,
  ...INVARIANT_SET,
]);

export function addHungarianWord(word: string): void {
  const normalized = word.trim().toLocaleLowerCase('hu-HU');
  if (normalized.length >= 3 && normalized.length <= 8) {
    HUNGARIAN_WORD_SET.add(normalized);
  }
}

// Alapvető magyar ragozási és képzőszabályok ellenőrzött magyar szótövekre
const HUNGARIAN_SUFFIXES = [
  'ból', 'ből', 'ról', 'ről', 'tól', 'től', 'nak', 'nek', 'ban', 'ben',
  'val', 'vel', 'hoz', 'hez', 'höz', 'ért', 'ként', 'kor', 'nál', 'nél',
  'okat', 'eket', 'ököt', 'akat', 'kat', 'ket',
  'ok', 'ek', 'ök', 'ak', 'ot', 'et', 'öt', 'at', 'on', 'en', 'ön',
  'os', 'es', 'ös', 'as', 'ás', 'és', 'ba', 'be', 'ra', 're', 'ig', 'ul', 'ül',
  'ni', 'va', 've', 'tlan', 'tlen', 'atlan', 'etlen',
  'k', 't', 'n', 's', 'i',
];

// Váltakozó és kétbetűs magyar szótövek (önállóan nem feltétlenül érvényesek, csak toldalékkal)
const INFLECTED_ONLY_STEMS = new Set([
  'fa', 'fő', 'hó', 'hő', 'jó', 'kő', 'ló', 'lő', 'nő', 'só', 'sző', 'tó', 'tő',
  'lov', 'köv', 'füv', 'tav', 'hav', 'csöv', 'töv', 'darv', 'falv', 'bokr',
  'madar', 'kanal', 'kenyer', 'szeker', 'pohar', 'kezek', 'kez', 'viz', 'tüz',
  'jeg', 'nyar', 'tel', 'szel', 'nev',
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

export function findPossibleWordsForAnchor(anchor: string): string[] {
  const rackCounts = getCharCounts(anchor);
  const found: string[] = [];
  for (const candidate of HUNGARIAN_WORD_SET) {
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

export function generateRoundPuzzle(recentAnchors: string[] = []): RoundPuzzle {
  const candidates = ANCHOR_WORDS_8.filter((w) => !recentAnchors.includes(w));
  const pool = candidates.length > 0 ? candidates : ANCHOR_WORDS_8;

  // Prefer anchors with rich sub-word counts (>= 8)
  const shuffledPool = shuffleArray(pool);
  let chosenAnchor = shuffledPool[0];
  let possibleWords: string[] = [];

  for (const candidate of shuffledPool) {
    const words = findPossibleWordsForAnchor(candidate);
    if (words.length >= 8) {
      chosenAnchor = candidate;
      possibleWords = words;
      break;
    }
    if (words.length > possibleWords.length) {
      chosenAnchor = candidate;
      possibleWords = words;
    }
  }

  // Ensure the anchor itself is in the lexicon set
  HUNGARIAN_WORD_SET.add(chosenAnchor.toLocaleLowerCase('hu-HU'));
  if (!possibleWords.includes(chosenAnchor.toLocaleLowerCase('hu-HU'))) {
    possibleWords = [chosenAnchor.toLocaleLowerCase('hu-HU'), ...possibleWords];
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
  };
}

export function isValidHungarianWord(word: string): boolean {
  const normalized = word.trim().toLocaleLowerCase('hu-HU');
  if (normalized.length < 3 || normalized.length > 8) return false;
  return HUNGARIAN_WORD_SET.has(normalized) || isValidInflectedBaseWord(normalized);
}
