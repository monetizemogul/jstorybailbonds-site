import { lazy, Suspense } from 'react';
import { Helmet } from 'react-helmet-async';
import Hero from '../components/Hero';
import LazyRender from '../components/LazyRender';
import { getSeoForHome } from '../utils/seoData';

const Calculator = lazy(() => import('../components/Calculator'));
const Process = lazy(() => import('../components/Process'));
const Contact = lazy(() => import('../components/Contact'));
const FAQ = lazy(() => import('../components/FAQ'));
const WorkRecord = lazy(() => import('../components/WorkRecord'));
const ServiceAreas = lazy(() => import('../components/ServiceAreas'));

export default function HomePage() {
  const seo = getSeoForHome();

  return (
    <main>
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
      <LazyRender>
        <Suspense fallback={<div className="h-40 bg-brand-bg animate-pulse" />}>
          <Process />
        </Suspense>
      </LazyRender>
      <LazyRender>
        <Suspense fallback={<div className="h-40 bg-brand-bg animate-pulse" />}>
          <WorkRecord />
        </Suspense>
      </LazyRender>
      <LazyRender>
        <Suspense fallback={<div className="h-40 bg-brand-bg animate-pulse" />}>
          <ServiceAreas />
        </Suspense>
      </LazyRender>
      <LazyRender>
        <Suspense fallback={<div className="h-40 bg-brand-bg animate-pulse" />}>
          <Calculator />
        </Suspense>
      </LazyRender>
      <LazyRender>
        <Suspense fallback={<div className="h-40 bg-brand-bg animate-pulse" />}>
          <FAQ />
        </Suspense>
      </LazyRender>
      <LazyRender>
        <Suspense fallback={<div className="h-40 bg-brand-bg animate-pulse" />}>
          <Contact />
        </Suspense>
      </LazyRender>
    </main>
  );
}
