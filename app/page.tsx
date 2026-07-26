export default function Home() {
  return (
    <main className="hub">
      <header className="hub-header">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/demos/linear/vendor/dfw_logo_horizontal.svg"
          alt="Dayforce Flex Work"
          className="hub-logo"
        />
        <h1>DFW V1 Sales Demos</h1>
        <p className="hub-sub">
          Deployable sales demos for Dayforce Flex Work V1, built in the Flex
          Work V1 Claude Design project and served here as static apps.
        </p>
      </header>

      <section className="hub-grid">
        <a
          className="demo-card demo-card--primary"
          href="/demos/linear/index.html"
        >
          <span className="demo-tag">Flagship</span>
          <h2>Linear Demo</h2>
          <p>
            The on-rails walkthrough of the Flex Work V1 app — a scripted step
            list with Everest presenter controls, speaker notes, and an
            emulated worker phone.
          </p>
          <span className="demo-cta">Launch demo →</span>
        </a>

        <a className="demo-card" href="/demos/linear/baseline.html">
          <span className="demo-tag demo-tag--muted">Reference</span>
          <h2>Baseline App</h2>
          <p>
            The same Flex Work V1 build with free navigation — every page,
            role, and state reachable without the demo script.
          </p>
          <span className="demo-cta">Open baseline →</span>
        </a>
      </section>

      <footer className="hub-footer">
        <p>
          Source of truth: the Flex Work V1 Claude Design project. See
          CLAUDE.md for the sync workflow.
        </p>
      </footer>
    </main>
  );
}
