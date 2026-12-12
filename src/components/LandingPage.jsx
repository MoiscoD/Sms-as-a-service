export default function LandingPage({ onLogin, onRegister }) {
  const features = [
    {
      icon: '◉',
      title: 'Keep contacts organized',
      description: 'Add phone numbers manually or import contacts from CSV, Excel, or vCard files.',
    },
    {
      icon: '▤',
      title: 'Prepare campaigns',
      description: 'Write a message, choose recipients, and keep campaign activity together in one place.',
    },
    {
      icon: '₦',
      title: 'Manage your wallet',
      description: 'View your account balance and start a wallet top-up through the connected payment flow.',
    },
  ]

  return (
    <main className="landing-page" id="top">
      <header className="landing-header">
        <a className="brand" href="#top" aria-label="Dar Elmer SMS home">
          <img className="brand-logo" src="/dar-elmers-icon.png" alt="" />
          <span className="brand-name">Dar Elmer’s<small>Digital Services</small></span>
        </a>
        <nav className="landing-nav" aria-label="Public navigation">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <button className="landing-login" onClick={onLogin}>Log in</button>
          <button className="button button-primary landing-nav-cta" onClick={onRegister}>Create account</button>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <span className="landing-pill"><span /> SIMPLE SMS CAMPAIGN TOOLS</span>
          <h1>Reach your audience, <span>one message at a time.</span></h1>
          <p>
            Organize your contacts, prepare SMS campaigns, and manage your messaging
            wallet from one straightforward workspace.
          </p>
          <div className="landing-actions">
            <button className="button button-primary landing-primary-cta" onClick={onRegister}>
              Get started <span aria-hidden="true">→</span>
            </button>
            <button className="landing-secondary-cta" onClick={onLogin}>I already have an account</button>
          </div>
          <div className="landing-assurance">
            <span className="assurance-check">✓</span>
            Contact import <span>·</span> Campaign tracking <span>·</span> Wallet tools
          </div>
        </div>
        <div className="landing-hero-visual" aria-hidden="true">
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="visual-phone">
            <div className="phone-speaker" />
            <div className="phone-screen">
              <span className="phone-label">CAMPAIGN UPDATE</span>
              <strong>Message ready to go</strong>
              <span className="phone-message">Your audience is just a few clicks away.</span>
              <span className="phone-status"><i /> Draft saved</span>
            </div>
          </div>
          <div className="visual-note note-contact"><span>◉</span><div><strong>Contacts</strong><small>Organized in one place</small></div></div>
          <div className="visual-note note-campaign"><span>↗</span><div><strong>Campaigns</strong><small>Plan and track activity</small></div></div>
          <span className="visual-spark spark-one">🪪</span>
          <span className="visual-spark spark-two">✧</span>
        </div>
      </section>

      <section className="landing-features" id="features">
        <div className="landing-section-heading">
          <p className="eyebrow">YOUR SMS WORKSPACE</p>
          <h2>Everything you need to get organized</h2>
          <p>Simple tools to manage the essential steps of an SMS campaign.</p>
        </div>
        <div className="landing-feature-grid">
          {features.map((feature, index) => (
            <article className="landing-feature-card" key={feature.title}>
              <span className={`feature-icon feature-icon-${index}`}>{feature.icon}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-how" id="how-it-works">
        <div className="landing-section-heading">
          <p className="eyebrow">GET STARTED IN THREE STEPS</p>
          <h2>From contact list to campaign</h2>
          <p>Set up your workspace and prepare your first message.</p>
        </div>
        <div className="landing-steps">
          <article><span>01</span><div><h3>Create your account</h3><p>Register with your name, email, and phone number.</p></div></article>
          <article><span>02</span><div><h3>Add your contacts</h3><p>Enter phone numbers or import CSV, Excel, or vCard contacts while creating a campaign.</p></div></article>
          <article><span>03</span><div><h3>Prepare a campaign</h3><p>Write your message, select recipients, and review campaign status.</p></div></article>
        </div>
      </section>

      <section className="landing-bottom-cta">
        <div><p className="eyebrow">READY WHEN YOU ARE</p><h2>Bring your messaging workflow together.</h2><p>Create an account to explore the workspace.</p></div>
        <button className="button button-light" onClick={onRegister}>Create your account <span aria-hidden="true">→</span></button>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-main">
            <section className="footer-about">
              <h2>Dar Elmer’s Digital Services</h2>
              <p>Simple tools to organize contacts, prepare SMS campaigns, and manage your messaging workflow.</p>
            </section>
            <section className="footer-column">
              <h3>Explore</h3>
              <a href="#features">Features</a>
              <a href="#how-it-works">How it works</a>
            </section>
            <section className="footer-column">
              <h3>Get started</h3>
              <button onClick={onRegister}>Create an account</button>
              <button onClick={onLogin}>Log in</button>
            </section>
            <section className="footer-column footer-contact">
              <h3>Contact us</h3>
              <a href="/contact"> Report a concern </a>
              <a href="mailto:Darelmerdigitalservices@gmail.com">Darelmerdigitalservices@gmail.com</a>
              <span>
                <a href="tel:+2349034020905"> 📞 Dar Elmer’s Digital Services</a> <p>Support available 24 hours.</p>
              <p>Lagos, Nigeria</p> 
              </span>
              
              
            </section>
            <section className="footer-column footer-socials">
              <h3>Connect</h3>
              <a href="https://wa.me/2349034020905" target="_blank" rel="noreferrer">
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.4-4.1A8 8 0 1 1 20 11.5Z" />
                  <path d="M9 8.5c.3-.5.7-.5 1-.2l.8 1.3c.2.3.1.5-.1.7l-.5.6c.6 1.2 1.5 2 2.7 2.6l.6-.6c.2-.2.5-.2.8-.1l1.3.7c.3.2.4.5.3.8-.3.8-1 1.2-1.8 1.2-2.8-.2-5.9-3.1-6.1-5.8-.1-.6.2-1.1 1-1.2Z" />
                </svg>
                <span>WhatsApp</span>
              </a>
              <a href="https://www.facebook.com/Darelmer%27sdigital" target="_blank" rel="noreferrer">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="11" fill="currentColor" />
                  <path d="M13.3 20v-7h2.4l.4-2.8h-2.8V8.4c0-.8.3-1.4 1.5-1.4h1.5V4.5c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4V10H7.7v3h2.4v7h3.2Z" fill="#fff" />
                </svg>
                <span>Facebook · Darelmer’sdigital</span>
              </a>
              <a href="https://x.com/darlemersdigital" target="_blank" rel="noreferrer">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.7 5.7 22H2.6l7.3-8.3L2.1 2h6.5l4.4 6.7zm-1.1 17.9h1.7L7.6 4H5.8z" fill="currentColor" />
                </svg>
                <span> @darlemersdigital</span>
                
              </a>
              
            </section>
          </div>
          <div className="landing-footer-bottom">
            <span>© {new Date().getFullYear()} Dar Elmer’s Digital Services. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </main>
  )
}
