// Retained only for compatibility with older local imports. No manual import actions.
export default function CatalogAdmin({ onBack }: { onBack: () => void; onChanged?: () => void }) {
  return <main className="mx-auto min-h-screen max-w-4xl p-6 sm:p-10">
    <button onClick={onBack} className="rounded-lg border border-navy-200 px-4 py-2">← Modullar</button>
    <h1 className="mt-8 text-2xl font-semibold">Tətbiqlər Keycloak-da idarə olunur</h1>
    <p className="mt-2 text-sm text-navy-700">Import tələb olunmur. Tətbiq, Home URL və istifadəçi giriş icazəsi Keycloak-da təyin edilir.</p>
  </main>
}
