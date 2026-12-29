import Link from "next/link";
import { KeepioWordmark } from "@/shared/ui/KeepioWordmark";
import {
  EFFECTIVE_DATE,
  type LegalBlock,
  type LegalDocument,
} from "../model/legal-document";

const EMAIL = /([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/;
const FOOTER_LINK =
  "inline-flex min-h-11 items-center rounded hover:underline focus-visible:focus-ring";

// INFO-01·INFO-02(FEAT-019 AC-01). 로그인 없이 열리고, 앱의 화면 모드를 따른다
export function LegalPage({ document }: { document: LegalDocument }) {
  const sections = document.sections.map((section, i) => ({
    ...section,
    id: section.id ?? `section-${i + 1}`,
    heading: `${i + 1}. ${section.title}`,
  }));
  return (
    <div className="flex min-h-dvh flex-col bg-surface text-foreground">
      <header className="border-b border-border-subtle">
        <div className="mx-auto w-full max-w-5xl px-5 min-[860px]:px-10">
          <Link
            href="/"
            className="inline-flex min-h-14 items-center rounded focus-visible:focus-ring"
          >
            <KeepioWordmark size={22} />
          </Link>
        </div>
      </header>
      <div className="mx-auto w-full max-w-5xl flex-1 px-5 pt-7 pb-14 min-[860px]:grid min-[860px]:grid-cols-[200px_minmax(0,1fr)] min-[860px]:gap-16 min-[860px]:px-10 min-[860px]:pt-12 min-[860px]:pb-22">
        <nav
          aria-label="목차"
          className="hidden self-start min-[860px]:sticky min-[860px]:top-8 min-[860px]:block"
        >
          <ol className="text-sm">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="flex min-h-9 items-center rounded break-keep text-muted-foreground hover:text-foreground focus-visible:focus-ring"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <main className="min-w-0 text-[15px] leading-[1.75] break-words break-keep text-foreground/85">
          <h1 className="text-[26px] leading-tight font-bold tracking-[-0.02em] text-foreground min-[860px]:text-[32px]">
            {document.title}
          </h1>
          <p className="mt-2.5 text-sm text-muted-foreground">
            시행일 {EFFECTIVE_DATE}
          </p>
          <div className="mt-7 rounded-2xl bg-muted px-6 py-5">
            <p className="font-bold text-foreground">먼저 요약하면</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {document.summary.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className="scroll-mt-4 pt-11"
            >
              <h2
                id={`${section.id}-title`}
                className="mb-2.5 text-lg font-bold tracking-[-0.01em] text-foreground"
              >
                {section.heading}
              </h2>
              <div className="space-y-2">
                {section.blocks.map((block, i) => (
                  <Block key={i} block={block} label={section.title} />
                ))}
              </div>
            </section>
          ))}
        </main>
      </div>
      <footer className="border-t border-border-subtle">
        <div className="mx-auto flex w-full max-w-5xl gap-5 px-5 py-3 text-sm text-muted-foreground min-[860px]:px-10">
          <Link href="/terms" className={FOOTER_LINK}>
            이용약관
          </Link>
          <Link href="/privacy" className={FOOTER_LINK}>
            개인정보처리방침
          </Link>
        </div>
      </footer>
    </div>
  );
}

function Block({ block, label }: { block: LegalBlock; label: string }) {
  if (block.type === "text") return <p>{withMailLinks(block.text)}</p>;
  if (block.type === "list") {
    return (
      <ul className="list-disc space-y-2 pl-5">
        {block.items.map((item) => (
          <li key={item}>{withMailLinks(item)}</li>
        ))}
      </ul>
    );
  }
  return (
    // 좁은 화면에서는 표만 가로로 넘긴다. 키보드로도 넘길 수 있게 초점을 받는다
    <div
      role="region"
      aria-label={`${label} 표`}
      tabIndex={0}
      className="overflow-x-auto rounded focus-visible:focus-ring"
    >
      <table className="w-full min-w-[560px] border-collapse text-left text-sm leading-relaxed">
        <thead>
          <tr className="border-b border-muted-foreground text-foreground">
            {block.head.map((cell) => (
              <th key={cell} scope="col" className="py-3 pr-3 font-bold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row) => (
            <tr key={row[0]} className="border-b border-border-subtle">
              {row.map((cell, i) => (
                <td key={i} className="py-3 pr-3 align-top whitespace-pre-line">
                  {withMailLinks(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// 글 속 이메일 주소를 메일 링크로 바꾼다(split의 홀수 칸이 주소다)
function withMailLinks(text: string): React.ReactNode {
  return text.split(EMAIL).map((part, i) =>
    i % 2 === 1 ? (
      <a
        key={i}
        href={`mailto:${part}`}
        className="rounded underline underline-offset-3 focus-visible:focus-ring"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );
}
