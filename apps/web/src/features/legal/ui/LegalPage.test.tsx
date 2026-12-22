import { render, screen, within } from "@testing-library/react";
import { PRIVACY } from "../model/privacy";
import { TERMS } from "../model/terms";
import { LegalPage } from "./LegalPage";

describe("약관·개인정보처리방침 (FEAT-019)", () => {
  it.each([PRIVACY, TERMS])(
    "AC-01: $title — 제목·시행일·요약·번호 붙은 절이 있고 목차가 그 절을 가리킨다",
    (document) => {
      const { container } = render(<LegalPage document={document} />);
      expect(
        screen.getByRole("heading", { level: 1, name: document.title }),
      ).toBeInTheDocument();
      expect(screen.getByText("시행일 2026년 12월 31일")).toBeInTheDocument();
      expect(screen.getByText("먼저 요약하면")).toBeInTheDocument();
      const headings = screen.getAllByRole("heading", { level: 2 });
      expect(headings.map((h) => h.textContent)).toEqual(
        document.sections.map((s, i) => `${i + 1}. ${s.title}`),
      );
      const toc = within(screen.getByRole("navigation", { name: "목차" }));
      const links = toc.getAllByRole("link");
      expect(links).toHaveLength(document.sections.length);
      links.forEach((link, i) => {
        const target = container.querySelector(link.getAttribute("href")!);
        expect(target).toContainElement(headings[i]);
      });
    },
  );

  it("AC-02: 방침에 위탁 회사·국외 보관 근거·책임자·도움받을 곳이 있다", () => {
    render(<LegalPage document={PRIVACY} />);
    const table = screen.getByRole("region", {
      name: "맡기는 곳과 해외 보관 표",
    });
    for (const company of ["Vercel", "Render", "Databricks", "Resend"]) {
      expect(
        within(table).getByRole("cell", { name: new RegExp(company) }),
      ).toBeInTheDocument();
    }
    expect(screen.getByText(/제28조의8 제1항 제3호/)).toBeInTheDocument();
    expect(screen.getByText(/개인정보 보호책임자: 조혜연/)).toBeInTheDocument();
    expect(screen.getByText(/개인정보침해신고센터/)).toBeInTheDocument();
  });

  it("AC-04: 약관의 #report 절에 문의 메일 링크와 보낼 내용이 있다", () => {
    const { container } = render(<LegalPage document={TERMS} />);
    const report = container.querySelector<HTMLElement>("#report")!;
    expect(report).toHaveTextContent("페이지 주소와 이유");
    expect(
      within(report).getByRole("link", { name: "keepio.link@gmail.com" }),
    ).toHaveAttribute("href", "mailto:keepio.link@gmail.com");
  });
});
