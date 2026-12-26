import { NAME, REPO } from '@/lib/env';

/** What a fresh copy shows until it knows its database and its door. */
export default function Setup({ missing }: { missing: string[] }) {
  return (
    <main className="setup"><div>
      <h1>{NAME} is almost yours</h1>
      <p>The app runs. It only does not know yet where to keep your year and whom to let in.</p>
      <section className="sheet pad"><h3>Three steps, about fifteen minutes</h3>
        <ol style={{ marginTop: 14 }}>
          <li>Run <code>npm run setup</code>. It asks for your two emails and writes one SQL file.</li>
          <li>Make a free Supabase project, paste that file into its SQL editor, and make a Google sign-in id.</li>
          <li>Fill in what is still missing here: {missing.map((m, i) => <span key={m}>{i ? ', ' : ''}<code>{m}</code></span>)}. On your computer they go into <code>.env.local</code>, on Vercel into Environment Variables. Then start the app again.</li>
        </ol>
        <p style={{ marginTop: 18 }}>Every click is described in {REPO ? <a href={`${REPO}/blob/main/docs/SETUP.md`}>docs/SETUP.md</a> : <code>docs/SETUP.md</code>}. To look around first, set <code>NEXT_PUBLIC_DEMO=1</code>.</p>
      </section>
    </div></main>
  );
}
