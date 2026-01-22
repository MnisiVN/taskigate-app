import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const normalizedMode = ["landing", "app", "admin", "full"].includes(mode)
    ? mode
    : "full";
  const appMode = normalizedMode;
  const appRoot =
    appMode === "full"
      ? __dirname
      : path.resolve(__dirname, "apps", appMode);
  const env = loadEnv(mode, appRoot, "");
  const enablePwa = appMode === "app" || appMode === "full";

  return {
    root: appRoot,
    envDir: appRoot,
    publicDir: path.resolve(__dirname, "public"),
    server: {
      host: "::",
      port: 8080,
    },
    build: {
      outDir:
        appMode === "full"
          ? path.resolve(__dirname, "dist")
          : path.resolve(__dirname, "dist", appMode),
      emptyOutDir: appMode === "full",
    },
    define: {
      "import.meta.env.VITE_APP_MODE": JSON.stringify(appMode),
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(env.VITE_SUPABASE_URL),
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(
        env.VITE_SUPABASE_PUBLISHABLE_KEY
      ),
      "import.meta.env.VITE_SUPABASE_PROJECT_ID": JSON.stringify(
        env.VITE_SUPABASE_PROJECT_ID
      ),
    },
    plugins: [
      react(),
      mode === "development" && componentTagger(),
      enablePwa &&
        VitePWA({
          registerType: "autoUpdate",
          includeAssets: ["favicon.ico", "robots.txt", "apple-touch-icon.png"],
          manifest: false, // Use the static manifest.webmanifest file instead
          workbox: {
            globPatterns: [
              "**/*.{js,css,html,ico,png,jpg,jpeg,svg,woff,woff2,webmanifest}",
            ],
            // Skip waiting for faster updates
            skipWaiting: true,
            clientsClaim: true,
            // Navigation fallback for SPA
            navigateFallback: "/index.html",
            navigateFallbackDenylist: [/^\/api/, /^\/functions/],
            runtimeCaching: [
              // Google Fonts stylesheets
              {
                urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
                handler: "StaleWhileRevalidate",
                options: {
                  cacheName: "google-fonts-stylesheets",
                  expiration: {
                    maxEntries: 10,
                    maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
                  },
                },
              },
              // Google Fonts webfonts
              {
                urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
                handler: "CacheFirst",
                options: {
                  cacheName: "google-fonts-webfonts",
                  expiration: {
                    maxEntries: 30,
                    maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
                  },
                  cacheableResponse: {
                    statuses: [0, 200],
                  },
                },
              },
              // Supabase API calls - Network only to prevent stale user data between sessions
              {
                urlPattern: /^https:\/\/.*\.supabase\.co\/rest\/v1\/.*/i,
                handler: "NetworkOnly",
              },
              // Supabase Auth - Network only (don't cache auth)
              {
                urlPattern: /^https:\/\/.*\.supabase\.co\/auth\/.*/i,
                handler: "NetworkOnly",
              },
              // Supabase Storage - Cache images
              {
                urlPattern:
                  /^https:\/\/.*\.supabase\.co\/storage\/v1\/object\/public\/.*/i,
                handler: "CacheFirst",
                options: {
                  cacheName: "supabase-storage-cache",
                  expiration: {
                    maxEntries: 200,
                    maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
                  },
                  cacheableResponse: {
                    statuses: [0, 200],
                  },
                },
              },
              // Supabase Edge Functions - Network first
              {
                urlPattern: /^https:\/\/.*\.supabase\.co\/functions\/.*/i,
                handler: "NetworkFirst",
                options: {
                  cacheName: "supabase-functions-cache",
                  expiration: {
                    maxEntries: 50,
                    maxAgeSeconds: 60 * 5, // 5 minutes
                  },
                  networkTimeoutSeconds: 15,
                  cacheableResponse: {
                    statuses: [0, 200],
                  },
                },
              },
              // External images (general)
              {
                urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/i,
                handler: "CacheFirst",
                options: {
                  cacheName: "image-cache",
                  expiration: {
                    maxEntries: 100,
                    maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
                  },
                },
              },
              // JS and CSS files
              {
                urlPattern: /\.(?:js|css)$/i,
                handler: "StaleWhileRevalidate",
                options: {
                  cacheName: "static-resources",
                  expiration: {
                    maxEntries: 60,
                    maxAgeSeconds: 60 * 60 * 24 * 7, // 7 days
                  },
                },
              },
            ],
          },
        }),
    ].filter(Boolean),
    css: {
      postcss: {
        plugins: [
          tailwindcss({
            config: path.resolve(__dirname, "tailwind.config.ts"),
          }),
          autoprefixer(),
        ],
      },
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
