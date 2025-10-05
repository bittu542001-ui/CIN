// pages/_app.tsx
import '../styles/globals.css'; // keep if you have global css; fine if empty
import type { AppProps } from 'next/app';
import Head from 'next/head';

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        {/* Quick Tailwind CDN for immediate styling (development/demo only) */}
        <script src="https://cdn.tailwindcss.com"></script>
        <link
  href="https://cdn.jsdelivr.net/npm/daisyui@4.10.2/dist/full.min.css"
  rel="stylesheet"
  type="text/css"
/>

        {/* Optional: configure Tailwind on the fly if you want custom colors */}
        <script
          dangerouslySetInnerHTML={{
            __html: `tailwind.config = { theme: { extend: {} } }`,
          }}
        />
      </Head>
      <div className="font-sans antialiased p-6">
        <Component {...pageProps} />
      </div>
    </>
  );
}
