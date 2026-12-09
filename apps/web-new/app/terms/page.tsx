export default function TermsPage() {
  return (
    <main className="page-shell">
      <section className="page-header">
        <span className="hero-kicker">Terms</span>
        <h1>Terms of use</h1>
        <p className="muted-copy">
          These terms explain the basic rules for creating an account, using BEJELI,
          and posting content on the platform.
        </p>
      </section>

      <section className="content-card stack-gap">
        <div>
          <h2>Account use</h2>
          <p className="muted-copy">
            You are responsible for the accuracy of the information you add to your
            account and for keeping your sign-in details secure.
          </p>
        </div>

        <div>
          <h2>Platform content</h2>
          <p className="muted-copy">
            You keep ownership of the content you upload, but you grant BEJELI the
            right to display and process it so your profile, posts, and discovery
            features work correctly.
          </p>
        </div>

        <div>
          <h2>Acceptable use</h2>
          <p className="muted-copy">
            Do not upload unlawful, misleading, abusive, or unauthorized content, and
            do not attempt to misuse the platform or access other accounts.
          </p>
        </div>

        <div>
          <h2>Changes</h2>
          <p className="muted-copy">
            BEJELI may update these terms as the platform evolves. Continued use of
            the service after updates means you accept the latest version.
          </p>
        </div>
      </section>
    </main>
  );
}
