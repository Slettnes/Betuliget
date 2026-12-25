interface RulesViewProps {
  roundSeconds?: number;
  leaderboardLimit?: number;
  wordleDailyLimit?: number;
  onStartGame: () => void;
  onStartWordle: () => void;
  onStartWordSea?: () => void;
}

export function RulesView({
  roundSeconds = 90,
  leaderboardLimit = 10,
  wordleDailyLimit = 3,
  onStartGame,
  onStartWordle,
  onStartWordSea,
}: RulesViewProps) {
  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8 relative z-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDD4C6] pb-5 sm:pb-6">
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2E2A25]">
            Játékszabályok és pontszámítás
          </h1>
          <p className="text-sm text-[#6E655B]">
            Minden tudnivaló a {roundSeconds} másodperces Szókirakóról, az 5 betűs Szókitalálóról,
            a 7×7-es Szótengerről és a tájszó módról.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={onStartGame}
            className="flex-1 sm:flex-none px-5 py-3 sm:py-2.5 min-h-[44px] text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Szókirakó ({roundSeconds} mp)
          </button>
          <button
            type="button"
            onClick={onStartWordle}
            className="flex-1 sm:flex-none px-4 py-3 sm:py-2.5 min-h-[44px] text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            5 betűs Szókitaláló
          </button>
          {onStartWordSea && (
            <button
              type="button"
              onClick={onStartWordSea}
              className="flex-1 sm:flex-none px-4 py-3 sm:py-2.5 min-h-[44px] text-sm font-medium text-[#2E2A25] bg-[#EFEAE0] border border-[#DDD4C6] rounded-lg hover:bg-[#E7E0D3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Szótenger (7×7)
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
            1. A {roundSeconds} másodperces kör és a ráadás
          </h2>
          <p className="text-sm leading-relaxed text-[#6E655B]">
            Minden versenykör pontosan {roundSeconds} másodpercig tart, és egy véletlenszerűen
            összekevert 8 betűs készletből indul. A cél, hogy minél több értelmes, 3–8 betűs magyar
            szót rakj ki (a Magyar Értelmező Kéziszótár szókincséből).
          </p>
          <p className="text-sm leading-relaxed text-[#6E655B]">
            Ha lejárt az idő, a hivatalos eredményed lezárul, és szabadon választhatsz: azonnal
            megnézed az összesítőt, vagy{' '}
            <strong className="text-[#2E2A25]">versenyen kívül, időkorlát nélkül</strong> töprengsz
            tovább a maradék szavakon.
          </p>
        </section>

        <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
            2. Irányítás kétféleképpen
          </h2>
          <ul className="text-sm leading-relaxed text-[#6E655B] space-y-2">
            <li>
              <strong className="text-[#2E2A25]">Kör vagy tálca módban:</strong> Húzd végig az ujjad
              a betűkeréken a gyors beküldéshez, vagy válts Tálca nézetre a kattintós/áthúzós
              építéshez.
            </li>
            <li>
              <strong className="text-[#2E2A25]">Billentyűzettel:</strong> Gépeld a betűket
              közvetlenül (ékezetekkel: á, é, í, ó, ö, ő, ú, ü, ű). A{' '}
              <span className="font-mono text-xs bg-[#EFEAE0] px-1.5 py-0.5 rounded">Backspace</span>{' '}
              törli az utolsó betűt, az{' '}
              <span className="font-mono text-xs bg-[#EFEAE0] px-1.5 py-0.5 rounded">Enter</span>{' '}
              beküldi a szót, a{' '}
              <span className="font-mono text-xs bg-[#EFEAE0] px-1.5 py-0.5 rounded">Szóköz</span>{' '}
              keveri a készletet, az{' '}
              <span className="font-mono text-xs bg-[#EFEAE0] px-1.5 py-0.5 rounded">Esc</span>{' '}
              üríti a tálcát.
            </li>
          </ul>
        </section>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
            3. 5 betűs Szókitaláló
          </h2>
          <p className="text-sm leading-relaxed text-[#6E655B]">
            Ebben a játékmódban legfeljebb{' '}
            <strong className="text-[#2E2A25]">6 próbálkozásból</strong> kell kitalálnod a rejtett
            5 betűs magyar szót. A kettős és hármas mássalhangzók (
            <strong className="text-[#2E2A25]">CS, DZ, DZS, GY, LY, NY, SZ, TY, ZS</strong>) egy-egy
            önálló billentyűnek és egyetlen mezőnek számítanak.
          </p>
          <p className="text-sm leading-relaxed text-[#6E655B]">
            Minden tipp után a zöld pipás mező jó helyen lévő betűt, a terrakotta karikás mező rossz
            helyen lévő találatot, a homokszínű mező pedig hiányzó betűt jelez.
            {wordleDailyLimit > 0 ? (
              <>
                {' '}
                Naponta legfeljebb <strong className="text-[#2E2A25]">{wordleDailyLimit}</strong>{' '}
                befejezett kör játszható.
              </>
            ) : (
              ' Jelenleg korlátlan számú kör játszható naponta.'
            )}
          </p>
        </section>

        <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
            4. Csak tájszavak mód
          </h2>
          <p className="text-sm leading-relaxed text-[#6E655B]">
            A főoldalon (és a Szókitalálóban is) átválthatsz{' '}
            <strong className="text-[#2E2A25]">Csak tájszavak</strong> módra. Ilyenkor a megfejtések
            kizárólag hiteles magyar tájszavak, a kör végén pedig minden szó köznyelvi jelentését és
            tájegységét is elolvashatod.
          </p>
        </section>
      </div>

      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-3">
        <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
          5. Szótenger (7×7-es betűnégyzet)
        </h2>
        <p className="text-sm leading-relaxed text-[#6E655B]">
          A <strong className="text-[#2E2A25]">Szótengerben</strong> egy 7×7-es betűrácsban
          legfeljebb <strong className="text-[#2E2A25]">20</strong> darab, 3–7 betűs magyar szót
          találsz <strong className="text-[#2E2A25]">egyenes vonalban, mind a 8 irányban</strong>{' '}
          (vízszintesen, függőlegesen, átlósan, előre és visszafelé). A szavak egymást
          keresztezhetik, de ugyanazon a vonalon nem lóghatnak egymásba.
        </p>
        <p className="text-sm leading-relaxed text-[#6E655B]">
          A hivatalos kör <strong className="text-[#2E2A25]">150 másodpercig</strong> (2:30) tart,
          utána versenyen kívül tovább töprenghetsz. A Szótenger{' '}
          <strong className="text-[#2E2A25]">külön Top {leaderboardLimit} toplistát</strong> kap,
          ahová a köznyelvi és a tájszavas hivatalos eredmények egyaránt felkerülnek — a tájszavas
          körök egyértelműen külön jelölve és szűrhetően.
        </p>
      </section>

      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
          6. Pontozás, Top {leaderboardLimit} toplista és jutalompálya
        </h2>
        <p className="text-sm text-[#6E655B]">
          A köznyelvi {roundSeconds} másodperces körök hivatalos eredményei kerülnek fel a közös{' '}
          <strong className="text-[#2E2A25]">Top {leaderboardLimit} toplistára</strong>. A pontszám
          a szóhossz alapértékéből, a felhasznált betűk ritkaságából (6-szoros súllyal), valamint a
          körön belüli hibátlan sorozat-szorzóból (legfeljebb ×1.5) áll össze.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse tabular-nums">
            <thead>
              <tr className="border-b border-[#DDD4C6] text-[#6E655B]">
                <th className="py-2.5 pr-4 font-medium">Szóhossz</th>
                <th className="py-2.5 pr-4 font-medium">Nehézségi fok</th>
                <th className="py-2.5 pr-4 font-medium">Alappont</th>
                <th className="py-2.5 font-medium">Betűérték példák</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0] text-[#2E2A25]">
              <tr>
                <td className="py-2.5 pr-4 font-mono">3 betű</td>
                <td className="py-2.5 pr-4">Könnyű</td>
                <td className="py-2.5 pr-4 font-mono">15 pt</td>
                <td className="py-2.5 text-[#6E655B]">A, E, T, L, N, S (1 pt)</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono">4 betű</td>
                <td className="py-2.5 pr-4">Könnyű</td>
                <td className="py-2.5 pr-4 font-mono">35 pt</td>
                <td className="py-2.5 text-[#6E655B]">K, I, O, R (2 pt) · Á, É, G, M, Z (3 pt)</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono">5 betű</td>
                <td className="py-2.5 pr-4">Közepes</td>
                <td className="py-2.5 pr-4 font-mono">65 pt</td>
                <td className="py-2.5 text-[#6E655B]">B, D, V, H, J, P (4 pt)</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono">6 betű</td>
                <td className="py-2.5 pr-4">Haladó</td>
                <td className="py-2.5 pr-4 font-mono">115 pt</td>
                <td className="py-2.5 text-[#6E655B]">Ó, Ö, Ü, U, F, C (5 pt)</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono">7–8 betű</td>
                <td className="py-2.5 pr-4">Mester</td>
                <td className="py-2.5 pr-4 font-mono">190–310 pt</td>
                <td className="py-2.5 text-[#6E655B]">Ő, Í, Ú (7 pt) · Ű (8 pt)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
