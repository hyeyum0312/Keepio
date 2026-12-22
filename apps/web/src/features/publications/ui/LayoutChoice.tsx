import type { PublicationLayout } from "../model/usePublications";

const OPTIONS: { value: PublicationLayout; label: string; icon: string }[] = [
  {
    value: "card",
    label: "카드형",
    icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  },
  {
    value: "list",
    label: "목록형",
    icon: "M4 5h5v5H4zM4 14h5v5H4zM13 6h7M13 9h4M13 15h7M13 18h4",
  },
];

// FEAT-020 AC-06. 공유 페이지의 링크 보기 방식. 고른 것은 테두리와 체크로 보인다(색만으로 구분하지 않는다)
export function LayoutChoice({
  name,
  value,
  onChange,
}: {
  name: string;
  value: PublicationLayout;
  onChange: (value: PublicationLayout) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">링크 보기 방식</legend>
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className="flex min-h-13 cursor-pointer items-center gap-2.5 rounded-xl px-3.5 text-sm font-semibold ring-1 ring-border ring-inset has-checked:bg-muted has-checked:ring-2 has-checked:ring-foreground has-focus-visible:focus-ring"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <Icon path={option.icon} />
            {option.label}
            <span className="ml-auto hidden text-primary peer-checked:block">
              <Icon path="M5 12.5l4.5 4.5L19 7.5" strokeWidth={2.4} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Icon({
  path,
  strokeWidth = 1.6,
}: {
  path: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}
