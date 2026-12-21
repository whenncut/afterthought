import Link from "next/link";

function ThoughtMap() {
  return (
    <div className="thought-map" aria-hidden="true">
      <svg className="map-lines" viewBox="0 0 540 410" fill="none">
        <path d="M270 207C202 207 191 108 113 108" />
        <path d="M270 207C201 207 189 302 113 302" />
        <path d="M270 207C338 207 354 108 430 108" />
        <path d="M270 207C338 207 354 302 430 302" />
      </svg>
      <div className="map-node map-node-main">
        <span className="node-mark">✳</span>
        <span>
          Make it
          <br />
          simpler
        </span>
      </div>
      <div className="map-node map-node-one">
        <span className="node-dot dot-coral" />
        <span>
          Remove extra
          <br />
          steps
        </span>
      </div>
      <div className="map-node map-node-two">
        <span className="node-dot dot-blue" />
        <span>
          Start with
          <br />
          the problem
        </span>
      </div>
      <div className="map-node map-node-three">
        <span className="node-dot dot-yellow" />
        <span>
          Ask better
          <br />
          questions
        </span>
      </div>
      <div className="map-node map-node-four">
        <span className="node-dot dot-green" />
        <span>
          Share early
          <br />
          and often
        </span>
      </div>
      <span className="map-caption">Ideas, connected.</span>
      <span className="map-sparkle sparkle-one">✳</span>
      <span className="map-sparkle sparkle-two">✳</span>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="google-mark">
      <path
        fill="#4285F4"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.7-5.1c-1.8 1.2-4 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2H5.9v5.3A20 20 0 0 0 24 44Z"
      />
      <path
        fill="#FBBC05"
        d="M12.8 27.9a12 12 0 0 1 0-7.8v-5.3H5.9a20 20 0 0 0 0 18.4l6.9-5.3Z"
      />
      <path
        fill="#EA4335"
        d="M24 11.9c3 0 5.7 1 7.8 3.1l5.9-5.9A19.7 19.7 0 0 0 24 4 20 20 0 0 0 5.9 14.8l6.9 5.3c1.6-4.7 6-8.2 11.2-8.2Z"
      />
    </svg>
  );
}

export default function Home() {
  return (
    <main className="signup-page">
      <section className="signup-shell" aria-labelledby="signup-title">
        <div className="signup-art-panel">
          <Link className="brand" href="/" aria-label="After Thought home">
            <span className="brand-icon">a</span>
            <span>after thought</span>
          </Link>
          <ThoughtMap />
          <p className="art-footer">
            From the board
            <br />
            to the bigger picture.
          </p>
        </div>

        <div className="signup-content">
          <div className="mobile-brand brand">
            <span className="brand-icon">a</span>
            <span>after thought</span>
          </div>
          <div className="signup-copy">
            <span className="eyebrow">
              <span className="eyebrow-dot" /> YOUR IDEAS, IN GOOD COMPANY
            </span>
            <h1 id="signup-title">
              A little more
              <br />
              room to think.
            </h1>
            <p className="signup-description">
              Turn the things you sketch out together into ideas you can find,
              revisit, and build on.
            </p>
            <a className="google-button" href="/api/auth/google">
              <GoogleMark />
              <span>Continue with Google</span>
              <span className="button-arrow" aria-hidden="true">
                ↗
              </span>
            </a>
            <p className="signup-note">
              One account for all your boards. Free to get started.
            </p>
          </div>
          <footer className="signup-footer">
            <span>
              By continuing, you agree to our <a href="#terms">Terms</a> and{" "}
              <a href="#privacy">Privacy Policy</a>.
            </span>
            <span className="secure-note">
              <span className="lock-icon">⌑</span> Private by design
            </span>
          </footer>
        </div>
      </section>
      <p className="page-note">A good idea deserves a second thought.</p>
    </main>
  );
}
