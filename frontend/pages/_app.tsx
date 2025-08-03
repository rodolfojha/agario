import type { AppProps } from 'next/app';
import Head from 'next/head';
import { AuthProvider } from '../providers/AuthProvider';

// Importar estilos
import '../styles/globals.css';

function MyApp({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        {/* Google Identity Services */}
        <script 
          src="https://accounts.google.com/gsi/client" 
          async 
          defer
        />
        {/* Meta tags */}
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Juega Agar.io con dinero real usando criptomonedas" />
        <title>Solana Agar - Juego Multijugador con Premios Reales</title>
      </Head>
      
      <AuthProvider>
        <div className="app-container">
          <Component {...pageProps} />
        </div>
      </AuthProvider>
    </>
  );
}

export default MyApp;