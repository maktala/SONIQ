import React, { useMemo, useState } from 'react';

const tracks = [
  { id: 1, title: 'City Lights', artist: 'Ayo K', genre: 'Afrobeats', mood: 'New release', color: 'coral', duration: '3:24' },
  { id: 2, title: 'Nkwagala', artist: 'Mira Sol', genre: 'R&B', mood: 'Trending', color: 'violet', duration: '2:58' },
  { id: 3, title: 'On My Way', artist: 'Kwezi', genre: 'Afropop', mood: 'New release', color: 'blue', duration: '3:41' },
  { id: 4, title: ' Kampala Nights', artist: 'DJ Luma', genre: 'Dancehall', mood: 'Popular', color: 'gold', duration: '3:12' },
  { id: 5, title: ' Katonda Wange', artist: 'Nana B', genre: 'Gospel', mood: 'Featured', color: 'green', duration: '4:05' },
  { id: 6, title: 'Slow Down', artist: 'J-Rich', genre: 'R&B', mood: 'Popular', color: 'pink', duration: '3:33' }
];

const genres = ['All music', 'Afrobeats', 'Afropop', 'Dancehall', 'R&B', 'Gospel'];

function Artwork({ track, large = false }) {
  return <div className={`art art-${track.color} ${large ? 'art-large' : ''}`} aria-label={`${track.title} cover artwork`}>
    <span className="art-orbit" />
    <span className="art-mark">S</span>
    <span className="art-caption">SONIQ SOUNDS</span>
  </div>;
}

function App() {
  const [active, setActive] = useState('Home');
  const [genre, setGenre] = useState('All music');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [email, setEmail] = useState('');
  const [artistName, setArtistName] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const filtered = useMemo(() => tracks.filter(t => {
    const matchesGenre = genre === 'All music' || t.genre === genre;
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || `${t.title} ${t.artist} ${t.genre}`.toLowerCase().includes(q);
    return matchesGenre && matchesSearch;
  }), [genre, search]);

  function showDemo(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 4200);
  }

  function nav(name) {
    setActive(name);
    setMenuOpen(false);
    setNotice('');
  }

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => nav('Home')} aria-label="SONIQ home">
        <span className="brand-symbol">S</span><span>SONIQ<span className="brand-dot">.</span></span>
      </button>
      <nav className={`nav-links ${menuOpen ? 'nav-open' : ''}`}>
        {['Home', 'Discover', 'Artists', 'Downloads', 'Premium'].map(n =>
          <button key={n} className={active === n ? 'nav-link active' : 'nav-link'} onClick={() => nav(n)}>{n}</button>
        )}
      </nav>
      <div className="top-actions">
        <button className="outline-button signin" onClick={() => showDemo('Account sign-in will be connected when we add the secure backend.')}>Sign in</button>
        <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">☰</button>
      </div>
    </header>

    <main>
      {active === 'Home' || active === 'Discover' ? <>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="pulse" /> THE SOUND OF WHAT'S NEXT</div>
            <h1>Find your next<br/><em>favourite sound.</em></h1>
            <p>Discover independent music, meet the artists behind it, and take the songs you love with you.</p>
            <div className="hero-actions">
              <button className="primary-button" onClick={() => nav('Discover')}>Explore music <span>↗</span></button>
              <button className="text-button" onClick={() => nav('Artists')}>I'm an artist <span>→</span></button>
            </div>
            <div className="hero-foot"><span>✳ Independent voices</span><span>✳ Fresh discoveries</span><span>✳ Made for Africa</span></div>
          </div>
          <div className="hero-art-wrap">
            <div className="hero-glow" />
            <div className="hero-record"><div className="record-center">S<span>ONIQ</span></div></div>
            <div className="floating-card card-top"><span className="mini-dot" /> FRESH RELEASES <b>+</b></div>
            <div className="floating-card card-bottom"><span className="equalizer">▂ ▅ ▃ ▇ ▄</span><span><b>New sounds.</b><small>Every week.</small></span></div>
          </div>
        </section>

        <section className="content-section" id="discover">
          <div className="section-heading">
            <div><div className="eyebrow">YOUR DAILY SOUNDTRACK</div><h2>{active === 'Discover' ? 'Explore the music' : 'Fresh on SONIQ'}</h2></div>
            <button className="subtle-link" onClick={() => nav('Discover')}>View all <span>→</span></button>
          </div>
          <div className="toolbar">
            <div className="genre-list">{genres.map(g => <button key={g} onClick={() => setGenre(g)} className={genre === g ? 'chip selected' : 'chip'}>{g}</button>)}</div>
            <label className="searchbox"><span>⌕</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search songs or artists"/></label>
          </div>
          <div className="track-grid">
            {filtered.map((t, i) => <article className="track-card" key={t.id}>
              <div className="cover-wrap"><Artwork track={t}/><span className="track-tag">{t.mood}</span><button className="play-button" onClick={() => showDemo(`Preview for “${t.title}” will play after artists upload authorised audio.`)} aria-label={`Play ${t.title}`}>▶</button></div>
              <div className="track-info"><div><h3>{t.title}</h3><p>{t.artist}</p></div><button className="more-button" onClick={() => showDemo('Track options will be available when the music catalogue is connected.')}>•••</button></div>
              <div className="track-meta"><span>{t.genre}</span><span>{t.duration}</span></div>
            </article>)}
            {filtered.length === 0 && <div className="empty-state">No tracks match that search yet. Try another artist or genre.</div>}
          </div>
        </section>

        <section className="artist-banner">
          <div><div className="eyebrow">YOUR MUSIC. YOUR MOMENT.</div><h2>Are you making<br/><em>the next big sound?</em></h2><p>Bring your music to listeners who are ready to discover you.</p><button className="primary-button" onClick={() => nav('Artists')}>Join as an artist <span>↗</span></button></div>
          <div className="banner-stamp">MADE<br/>TO BE<br/><b>HEARD.</b></div>
        </section>
      </> : null}

      {active === 'Artists' && <section className="page-section">
        <div className="eyebrow">FOR THE CREATORS</div><h1 className="page-title">Your sound<br/><em>deserves a stage.</em></h1>
        <p className="page-intro">SONIQ is building a home for independent Ugandan artists. Register your interest and we'll contact you when artist uploads open.</p>
        <form className="artist-form" onSubmit={e => {e.preventDefault(); showDemo('Thanks! This is a prototype form; artist applications will be saved once we connect the database.');}}>
          <label>Artist or stage name<input required value={artistName} onChange={e => setArtistName(e.target.value)} placeholder="Your artist name"/></label>
          <label>Song or project title<input required value={songTitle} onChange={e => setSongTitle(e.target.value)} placeholder="What are you working on?"/></label>
          <label>Email address<input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></label>
          <button className="primary-button" type="submit">Register interest <span>↗</span></button>
          <small>Submitting this demo form does not upload music or create an account.</small>
        </form>
      </section>}

      {active === 'Downloads' && <section className="page-section">
        <div className="eyebrow">YOUR MUSIC LIBRARY</div><h1 className="page-title">Keep your<br/><em>favourites close.</em></h1>
        <p className="page-intro">Your purchased and saved downloads will appear here after you sign in. We're building secure accounts and download history next.</p>
        <div className="empty-library"><span>↓</span><h3>Your library is waiting</h3><p>Discover a song and save it here.</p><button className="primary-button" onClick={() => nav('Discover')}>Discover music</button></div>
      </section>}

      {active === 'Premium' && <section className="page-section premium-page">
        <div className="eyebrow">MORE MUSIC. MORE YOU.</div><h1 className="page-title">Make room for<br/><em>every rhythm.</em></h1>
        <p className="page-intro">Premium will add benefits like exclusive releases, special download bundles and an ad-light listening experience.</p>
        <div className="price-card"><div className="eyebrow">SONIQ PREMIUM · PROPOSED</div><div className="price">UGX 3,000 <small>/ month</small></div><ul><li>Premium download access</li><li>Exclusive artist releases</li><li>Personal music library</li><li>Support independent artists</li></ul><button className="primary-button" onClick={() => showDemo('Premium payments are not enabled in this prototype. We will connect a payment provider after testing.')}>Coming soon</button><small>Proposed launch pricing; not yet for sale.</small></div>
      </section>}
    </main>

    <footer className="footer">
      <div className="footer-brand"><span className="brand-symbol">S</span><span>SONIQ<span className="brand-dot">.</span></span></div>
      <p>Music without limits.</p><div className="footer-bottom"><span>© 2026 SONIQ · Prototype</span><span>Independent music. New discoveries.</span></div>
    </footer>

    {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice('')}>×</button></div>}
  </div>;
}

export default App;
