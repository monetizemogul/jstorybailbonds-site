import { Helmet } from 'react-helmet-async';
import Hero from '../components/Hero';
import Process from '../components/Process';
import WorkRecord from '../components/WorkRecord';
import ServiceAreas from '../components/ServiceAreas';
import Calculator from '../components/Calculator';
import FAQ from '../components/FAQ';
import Contact from '../components/Contact';
import { getSeoForHome } from '../utils/seoData';

export default function HomePage() {
  const seo = getSeoForHome();

  return (
    <main id="main-content" tabIndex={-1} className="focus:outline-none">
      <Helmet>
        <title>{seo.title}</title>
        <meta name="description" content={seo.description} />
        <meta name="keywords" content={seo.keywords} />
        <link rel="canonical" href={seo.canonicalUrl} />

        <meta property="og:title" content={seo.ogTitle} />
        <meta property="og:description" content={seo.ogDescription} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={seo.ogUrl} />
        <meta property="og:image" content={seo.ogImage} />
        <meta property="og:image:secure_url" content={seo.ogImage} />
        <meta property="og:site_name" content="Jody Story Bail Bonds" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content={seo.ogUrl} />
        <meta name="twitter:title" content={seo.twitterTitle} />
        <meta name="twitter:description" content={seo.twitterDescription} />
        <meta name="twitter:image" content={seo.twitterImage} />

        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': seo.schemaGraph,
          })}
        </script>
      </Helmet>
      <Hero />
      <Process />
      <WorkRecord />
      <ServiceAreas />
      <Calculator />
      <FAQ />
      <Contact />
    </main>
  );
}
