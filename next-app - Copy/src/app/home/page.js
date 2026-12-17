import AppHeader from "../components/AppHeader";

export default function HomePage() {
  return (
    <main className="home-page">
      <AppHeader name="there" activePage="home" />
      <div className="home-content">
        <section className="home-hero">
          <div className="home-hero-copy">
            <p className="eyebrow">YOUR AVASIA WORKSPACE</p>
            <h1>Welcome to Home Page!</h1>
            <p className="home-lead">pls help me Im under the water</p>
           
          </div>
          <img className="home-video" src="/videos/cat-ai.gif" alt="Animated homepage visual" />
         
        </section>
      </div>
    </main>
  );
}
