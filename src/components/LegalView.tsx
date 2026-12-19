import { ArrowLeft } from 'lucide-react';

interface LegalViewProps {
  kind: 'privacy' | 'terms';
  onBack: () => void;
  onSwitch: (target: 'PRIVACY' | 'TERMS') => void;
}

const UPDATED_DATE = '2026. december 18.';
const CONTACT_EMAIL = 'stafi@stafi.hu';

export function LegalView({ kind, onBack, onSwitch }: LegalViewProps) {
  const isPrivacy = kind === 'privacy';

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DDD4C6] pb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Vissza a játékhoz
        </button>

        <div className="inline-flex items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg">
          <button
            type="button"
            onClick={() => onSwitch('PRIVACY')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isPrivacy
                ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                : 'text-[#6E655B] hover:text-[#2E2A25]'
            }`}
          >
            Adatvédelem
          </button>
          <button
            type="button"
            onClick={() => onSwitch('TERMS')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !isPrivacy
                ? 'bg-[#FCFBF8] text-[#2E2A25] shadow-xs'
                : 'text-[#6E655B] hover:text-[#2E2A25]'
            }`}
          >
            Feltételek
          </button>
        </div>
      </div>

      <article className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 sm:p-10 space-y-7 text-[#2E2A25]">
        <header className="space-y-2 border-b border-[#EFEAE0] pb-5">
          <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight">
            {isPrivacy ? 'Adatvédelmi tájékoztató' : 'Felhasználási feltételek'}
          </h1>
          <p className="text-xs text-[#6E655B]">
            Betűliget (stafi.hu/betuliget) · Utolsó frissítés: {UPDATED_DATE}
          </p>
        </header>

        {isPrivacy ? (
          <div className="space-y-6 text-sm leading-relaxed text-[#4A433B]">
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                1. Az adatkezelő és elérhetősége
              </h2>
              <p>
                A <strong>Betűliget</strong> magyar nyelvű online szókirakó játék
                (<strong>https://stafi.hu/betuliget/</strong>) üzemeltetője és adatkezelője a játék
                tulajdonosa. Adatvédelmi kérdésekkel, törlési vagy adatkikérési igényekkel az alábbi
                e-mail-címen érhetsz el minket:{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="text-[#5D7357] underline underline-offset-2 font-medium"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                2. Milyen adatokat kezelünk?
              </h2>
              <p>
                A játék <strong>bejelentkezés nélkül is</strong> teljes értékűen használható. Ha
                vendégként játszol, csak a saját böngésződ helyi tárolójában
                (<span className="font-mono text-xs">localStorage</span>) mentjük az aktuális napi
                sorozatodat, a legjobb pontszámodat és a hangbeállítást — ezek az adatok nem
                kerülnek szerverre.
              </p>
              <p>
                Ha úgy döntesz, hogy <strong>Google-fiókkal</strong> vagy{' '}
                <strong>e-mail-címmel és jelszóval</strong> regisztrálsz, az alábbi adatokat
                kezeljük:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Azonosító adatok:</strong> e-mail-cím (kizárólag belépéshez,
                  megerősítéshez és jelszó-visszaállításhoz — a toplistán soha nem jelenik meg),
                  egyedi felhasználói azonosító (UID) és az általad választott megjelenő név.
                </li>
                <li>
                  <strong>Játékadatok:</strong> aktuális és leghosszabb napi sorozat, utolsó
                  játszott nap dátuma, lejátszott körök száma és egyéni rekordpontszám.
                </li>
                <li>
                  <strong>Nyilvános toplista-bejegyzések:</strong> a megjelenő neved, a körben
                  elért pontszámod, a kirakott szavak száma, a leghosszabb szó, a legértékesebb szó
                  pontszáma, az akkori napi sorozat és a bejegyzés időpontja.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                3. Az adatkezelés célja és jogalapja
              </h2>
              <p>
                Az adatkezelés célja a felhasználói fiók működtetése, az eredmények eszközök közötti
                szinkronizálása, a közös toplista megjelenítése és a visszaélések (pl. hamis vagy
                robotregisztrációk) megelőzése. A jogalap az önkéntes hozzájárulásod (GDPR 6. cikk
                (1) a) pont), valamint a szolgáltatás teljesítéséhez fűződő érdek (6. cikk (1) b)
                pont).
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                4. Adatfeldolgozók és adattárolás
              </h2>
              <p>
                A bejelentkezést és az eredmények biztonságos felhős tárolását a{' '}
                <strong>Google LLC (Google Firebase Authentication és Cloud Firestore)</strong>{' '}
                szolgáltatása végzi. A jelszavakat nem látjuk és nem tároljuk nyers formában; a
                hitelesítés titkosított kapcsolaton (HTTPS) történik.
              </p>
              <p>
                A játék nem értékesít személyes adatokat harmadik félnek, és nem használ hirdetési
                nyomkövető sütiket.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                5. Megőrzési idő és adataid törlése
              </h2>
              <p>
                A fiók- és játékadataidat addig őrizzük meg, amíg a fiókod aktív vagy amíg nem kéred
                a törlésüket. Helyi adataidat bármikor törölheted a böngésződ webhelyadatainak
                ürítésével.
              </p>
              <p>
                GDPR szerinti jogaid (hozzáférés, helyesbítés, törlés, adatkezelés korlátozása,
                adathordozhatóság) gyakorlásához írj a{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="text-[#5D7357] underline underline-offset-2 font-medium"
                >
                  {CONTACT_EMAIL}
                </a>{' '}
                címre — a kérést indokolatlan késedelem nélkül teljesítjük. Panasz esetén a Nemzeti
                Adatvédelmi és Információszabadság Hatósághoz (NAIH,{' '}
                <span className="font-mono text-xs">naih.hu</span>) fordulhatsz.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                6. Betűtipográfia és biztonsági elemek
              </h2>
              <p>
                A felület betűtípusai a Google Fonts szolgáltatásról töltődhetnek be. A
                regisztrációs űrlap beépített robot elleni ellenőrzése (képes kód és rejtett mező)
                kizárólag a böngésződben fut, harmadik félnek nem küld adatot.
              </p>
            </section>
          </div>
        ) : (
          <div className="space-y-6 text-sm leading-relaxed text-[#4A433B]">
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                1. A feltételek elfogadása
              </h2>
              <p>
                A <strong>Betűliget</strong> (<strong>https://stafi.hu/betuliget/</strong>)
                használatával elfogadod az alábbi felhasználási feltételeket. Ha nem értesz egyet
                velük, kérjük, ne használd a játékot.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                2. A szolgáltatás leírása
              </h2>
              <p>
                A Betűliget egy ingyenes, böngészőben futó magyar nyelvű szókirakó játék, amely 60
                másodperces köröket, szótár-ellenőrzést, helyi vagy felhős eredménymentést,
                nyilvános toplistát és a kör végén generált, menthető képeslap-jutalmakat kínál. A
                játék kizárólag szórakoztató és nyelvi készségfejlesztő célt szolgál.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                3. Fiók és tisztességes játék
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  Fiókodat önkéntesen hozhatod létre Google-fiókkal vagy megerősített e-mail-címmel.
                </li>
                <li>
                  Kérjük, hogy a toplistán megjelenő nevedben ne használj sértő, trágár, mások jogait
                  sértő vagy megtévesztő kifejezéseket.
                </li>
                <li>
                  Tilos automatizált scriptek, botok vagy a biztonsági szabályok kijátszásával
                  manipulálni a toplistát vagy túlterhelni a szolgáltatást.
                </li>
                <li>
                  Szabályszegés esetén az üzemeltető fenntartja a jogot a kifogásolt
                  toplista-bejegyzések eltávolítására vagy a fiók felfüggesztésére.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                4. Szellemi tulajdon és képeslapok
              </h2>
              <p>
                A játék megjelenése, felülete, grafikai elemei és saját forráskódja a Betűliget
                üzemeltetőjének szellemi tulajdonát képezik. A játék végén generált képeslap-tájat
                szabadon lementheted és megoszthatod személyes célra.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                5. Elérhetőség és felelősségkorlátozás
              </h2>
              <p>
                A szolgáltatást „jelenlegi állapotában” nyújtjuk, ingyenesen és garancia nélkül.
                Bár mindent megteszünk a folyamatos, hibamentes működésért, nem tudunk felelősséget
                vállalni átmeneti leállásokért, hálózati hibákért vagy adatvesztésért (beleértve a
                böngésző helyi tárolójában lévő adatokat is).
              </p>
              <p>
                A szótár folyamatosan bővül, de előfordulhat, hogy egyes ritkább vagy speciális
                ragozású szavak nem szerepelnek benne.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
                6. Módosítás és kapcsolat
              </h2>
              <p>
                Az üzemeltető fenntartja a jogot a feltételek és a játékfunkciók módosítására; a
                frissített szöveg mindig ezen az oldalon érhető el a módosítás dátumával. Kérdés
                vagy észrevétel esetén írj nekünk:{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="text-[#5D7357] underline underline-offset-2 font-medium"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </section>
          </div>
        )}
      </article>
    </main>
  );
}
