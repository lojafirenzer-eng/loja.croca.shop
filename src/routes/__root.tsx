import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { type ReactNode } from "react";

import appCss from "../styles.css?url";
import { COMPANY_INFO } from "../lib/company";

const ORGANIZATION_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "OnlineStore",
  name: COMPANY_INFO.brandName,
  legalName: COMPANY_INFO.legalName,
  taxID: COMPANY_INFO.cnpj,
  description:
    "Loja oficial da Crocá (Andaluz Comércio de Alimentos Ltda): morango inteiro liofilizado com cobertura de chocolate em pacotes selados de 250 g, com envio para todo o Brasil.",
  email: COMPANY_INFO.adminEmail,
  telephone: "+55-11-3271-5444",
  address: {
    "@type": "PostalAddress",
    streetAddress: "R. Visconde de Parnaíba, 79 - Brás",
    addressLocality: "São Paulo",
    addressRegion: "SP",
    postalCode: "03045-000",
    addressCountry: "BR",
  },
  contactPoint: [
    {
      "@type": "ContactPoint",
      contactType: "customer service",
      email: COMPANY_INFO.adminEmail,
      telephone: "+55-11-3271-5444",
      areaServed: "BR",
      availableLanguage: "Portuguese",
    },
  ],
});

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFAF8] px-4 text-[#1C1917]">
      <div className="max-w-md text-center">
        <p className="text-xs font-medium tracking-wide text-[#57534E]">Erro 404</p>
        <h1 className="mt-2 font-['Fraunces',Georgia,serif] text-3xl font-semibold text-[#1C1917]">
          Página não encontrada
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#57534E]">
          O endereço acessado não existe ou foi movido. Retorne à página inicial para consultar nosso catálogo e informações institucionais.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex h-11 items-center justify-center rounded-lg bg-[#3D231E] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#261512]"
          >
            Voltar para o início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFAF8] px-4 text-[#1C1917]">
      <div className="max-w-md text-center">
        <h1 className="font-['Fraunces',Georgia,serif] text-2xl font-semibold text-[#1C1917]">
          Não foi possível carregar esta página
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#57534E]">
          Ocorreu uma instabilidade temporária ao exibir o conteúdo. Você pode tentar novamente ou voltar para a página inicial.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-[#3D231E] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#261512]"
          >
            Tentar novamente
          </button>
          <Link
            to="/"
            className="inline-flex h-11 items-center justify-center rounded-lg border border-[#E7E5E4] bg-white px-5 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#F5F4F0]"
          >
            Página inicial
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Crocá — Morango Liofilizado com Chocolate | Loja Oficial" },
      {
        name: "description",
        content:
          "Morango inteiro liofilizado com cobertura de chocolate em 7 sabores (250 g). Preço transparente de R$ 35,89, envio pelos Correios e atendimento oficial.",
      },
      { property: "og:site_name", content: "Crocá" },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:title", content: "Crocá — Morango Liofilizado com Chocolate | Loja Oficial" },
      {
        property: "og:description",
        content:
          "Morango inteiro liofilizado com cobertura de chocolate em 7 sabores (250 g). Envio rastreável de São Paulo para todo o Brasil.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Crocá — Morango Liofilizado com Chocolate | Loja Oficial" },
      {
        name: "twitter:description",
        content:
          "Morango inteiro liofilizado com cobertura de chocolate em 7 sabores (250 g). Envio rastreável de São Paulo para todo o Brasil.",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/croca/symbol.svg", type: "image/svg+xml" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: ORGANIZATION_JSON_LD }}
        />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
    </QueryClientProvider>
  );
}
