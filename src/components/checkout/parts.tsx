import { Check, Pencil, ShieldCheckSolid } from "@/components/checkout/icons";
import { COMPANY_INFO } from "@/lib/company";
import type { ReactNode } from "react";

export function PixIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2.8l4.2 4.2-4.2 4.2L7.8 7zM12 12.8l4.2 4.2-4.2 4.2L7.8 17zM2.8 12L7 7.8l4.2 4.2L7 16.2zM12.8 12L17 7.8l4.2 4.2-4.2 4.2z" />
    </svg>
  );
}

export function CheckoutHeader() {
  return (
    <header className="border-b border-border bg-surface">
      <div className="overflow-hidden bg-primary py-1.5 text-xs font-semibold text-primary-foreground sm:py-2 sm:text-sm">
        <div className="co-marquee flex w-max gap-8 whitespace-nowrap sm:gap-10">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="flex gap-8 sm:gap-10">
              <span>Correios Grátis para todo o Brasil</span>
              <span>Pix ou cartão em até 5x, mesmo preço</span>
            </span>
          ))}
        </div>
      </div>
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-3.5 sm:h-16 sm:px-4">
        <a href="/" aria-label="Voltar para a loja Crocá">
          <img src="/croca/logo.svg" alt="Crocá" className="h-7 w-auto sm:h-9" width="120" height="34" />
        </a>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground sm:gap-2 sm:text-sm">
          <span>Ambiente seguro</span>
          <ShieldCheckSolid className="size-4 text-primary sm:size-5" />
        </div>
      </div>
    </header>
  );
}

export function CheckoutFooter() {
  return (
    <footer className="mt-8 border-t border-border bg-surface sm:mt-12">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-5 text-center text-xs text-muted-foreground sm:py-6 md:flex-row md:justify-between md:text-left">
        <div className="space-y-1">
          <p className="font-medium text-foreground">
            {COMPANY_INFO.legalName} — {COMPANY_INFO.cnpjFormatted}
          </p>
          <p>
            {COMPANY_INFO.distributionLabel} ({COMPANY_INFO.districtLabel}): {COMPANY_INFO.streetAddress} · {COMPANY_INFO.physicalStoreNote}
          </p>
          <p>
            Vendas:{" "}
            <a className="underline hover:text-primary" href={COMPANY_INFO.salesPhoneHref}>
              {COMPANY_INFO.salesPhone}
            </a>{" "}
            · Tel:{" "}
            <a className="underline hover:text-primary" href={COMPANY_INFO.landlinePhoneHref}>
              {COMPANY_INFO.landlinePhone}
            </a>{" "}
            · E-mail:{" "}
            <a className="underline hover:text-primary" href={`mailto:${COMPANY_INFO.supportEmail}`}>
              {COMPANY_INFO.supportEmail}
            </a>{" "}
            /{" "}
            <a className="underline hover:text-primary" href={`mailto:${COMPANY_INFO.adminEmail}`}>
              {COMPANY_INFO.adminEmail}
            </a>
          </p>
        </div>
        <nav className="flex flex-wrap justify-center gap-4 font-medium">
          <a className="hover:text-primary" href="/termos-e-condicoes">Termos</a>
          <a className="hover:text-primary" href="/politica-de-privacidade">Privacidade</a>
          <a className="hover:text-primary" href="/garantia">Trocas e devoluções</a>
        </nav>
      </div>
    </footer>
  );
}

export type StepState = "open" | "done" | "locked";

export function StepCard({
  number,
  title,
  hint,
  state,
  summary,
  onEdit,
  children,
}: {
  number: number;
  title: string;
  hint: string;
  state: StepState;
  summary?: ReactNode;
  onEdit?: () => void;
  children?: ReactNode;
}) {
  return (
    <section className="co-card p-4 sm:p-5 md:p-6" aria-labelledby={`step-${number}`} data-state={state}>
      <div className="flex items-start gap-2.5 sm:gap-3">
        <span className="co-step-badge" data-state={state} aria-hidden="true">
          {state === "done" ? <Check className="size-4" strokeWidth={3} /> : number}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2 id={`step-${number}`} className={`text-base font-extrabold leading-tight sm:text-lg ${state === "locked" ? "text-muted-foreground" : "text-primary"}`}>
              {title}
            </h2>
            {state === "done" && onEdit && (
              <button type="button" onClick={onEdit} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-strong sm:text-sm" aria-label={`Editar ${title}`}>
                <Pencil className="size-3.5" aria-hidden="true" /> Editar
              </button>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{state === "done" ? null : hint}</p>
          {state === "done" && summary && <div className="mt-1 text-xs leading-relaxed text-foreground sm:text-sm">{summary}</div>}
        </div>
      </div>
      {state === "open" && <div className="mt-4 sm:mt-5">{children}</div>}
    </section>
  );
}

export function Field({
  label,
  error,
  className = "",
  ...input
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string | undefined; name: string }) {
  const id = `co-${input.name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-foreground sm:mb-1.5 sm:text-sm">
        {label}
      </label>
      <input id={id} className="co-input" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-err` : undefined} {...input} />
      {error && (
        <p id={`${id}-err`} className="mt-1 text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
