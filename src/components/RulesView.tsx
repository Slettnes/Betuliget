interface RulesViewProps {
  onStartGame: () => void;
}

export function RulesView({ onStartGame }: RulesViewProps) {
  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDD4C6] pb-5 sm:pb-6">
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2E2A25]">
            Játékszabályok és pontszámítás
          </h1>
          <p className="text-sm text-[#6E655B]">
            Minden fontos tudnivaló a 60 másodperces körökről, a nehézségi szorzókról és a napi
            sorozatról.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartGame}
          className="w-full sm:w-auto px-5 py-3 sm:py-2.5 min-h-[44px] text-sm font-semibold text-[#FCFBF8] bg-[#5D7357] rounded-lg hover:bg-[#465941] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Kör indítása
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#2E2A25]">1. A kör menete</h2>
          <p className="text-sm leading-relaxed text-[#6E655B]">
            Minden kör pontosan 60 másodpercig tart, és egy véletlenszerűen összekevert 8 betűs
            készletből indul. A cél, hogy minél több értelmes, legalább 3 betűs (3–8 karakteres)
            magyar szót rakj ki az adott betűkből.
          </p>
          <p className="text-sm leading-relaxed text-[#6E655B]">
            Egy adott betűlapka egy szóban csak egyszer használható fel. A kör végeztével láthatod az
            összes további lehetséges szót is, amely a készletben rejtőzött.
          </p>
        </section>

        <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
            2. Irányítás kétféleképpen
          </h2>
          <ul className="text-sm leading-relaxed text-[#6E655B] space-y-2">
            <li>
              <strong className="text-[#2E2A25]">Egérrel vagy érintéssel:</strong> Kattints a
              betűkre a kiválasztáshoz, húzd át a lapkákat a tálcán a sorrend módosításához, vagy
              kattints a már lerakott betűre a visszavételhez.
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

      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
          3. Pontozás a szavak nehézsége alapján
        </h2>
        <p className="text-sm text-[#6E655B]">
          A szó pontszáma a szóhossz alapértékéből, a felhasznált betűk ritkaságából (6-szoros
          súllyal), valamint a körön belüli hibátlan sorozat-szorzóból (legfeljebb ×1.5) áll össze.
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

      <section className="bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-6 space-y-2.5">
        <h2 className="font-display text-xl font-semibold text-[#2E2A25]">
          4. Napi sorozat és jutalompálya
        </h2>
        <p className="text-sm leading-relaxed text-[#6E655B]">
          Ha egymást követő naptári napokon legalább egy kört befejezel, a napi sorozatod (day
          streak) eggyel nő. A kör végén a kirakott szavak jelentésvilágából egy interaktív
          jutalompálya is megnyitható.
        </p>
      </section>
    </main>
  );
}
