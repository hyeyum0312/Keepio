"use client";

import type { PublicationResponse } from "@keepio/api-client";
import { useId, useRef, useState } from "react";
import { LinkIcon } from "@/features/bookmarks";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { BUTTON_PRIMARY, BUTTON_SECONDARY, Modal } from "@/shared/ui/Modal";
import { Switch } from "@/shared/ui/Switch";
import { useToast } from "@/shared/ui/Toast";
import { displayAddress, pageAddress } from "../lib/page-address";
import { useSetPublication } from "../model/usePublications";
import { CopyAddressButton } from "./CopyAddressButton";

const SHOWN = [
  "버킷 이름, 설명, 표지",
  "링크 제목, 주소, 썸네일",
  "버킷에서 정한 순서",
];
const HIDDEN = [
  "내 이메일과 계정 정보",
  "카테고리, 태그",
  "직접 올린 썸네일 이미지",
];
const COPY_FAILED_MESSAGE = "주소를 길게 눌러 복사해 주세요.";

// BKT-02-M2 공유 페이지 만들기·관리(FEAT-018 AC-01~06). 시작하면 같은 모달이 관리 상태로 바뀐다.
// 실패 문구는 모달 안에 보인다: <dialog>가 맨 위 층이라 토스트가 뒤에 가려진다
export function ShareModal({
  bucket,
  publication,
  noteCount = 0,
  onClose,
}: {
  bucket: { id: string; title: string };
  publication: PublicationResponse | null;
  // 만들기에서만 쓴다(메모가 없으면 메모 스위치를 숨긴다)
  noteCount?: number;
  onClose: () => void;
}) {
  const toast = useToast();
  const setPublication = useSetPublication();
  const [current, setCurrent] = useState(publication);
  const [showNotes, setShowNotes] = useState(publication?.showNotes ?? false);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const addressField = useRef<HTMLInputElement>(null);
  const id = useId();

  async function save(input: { active: boolean; showNotes: boolean }) {
    setBusy(true);
    setError(null);
    const r = await setPublication(bucket.id, input);
    setBusy(false);
    if (!r.ok) {
      setError(r.message);
      return false;
    }
    setCurrent(r.value);
    setShowNotes(r.value.showNotes);
    return true;
  }

  // AC-04. 공유 중에는 바로 저장하고, 실패하면 스위치를 되돌린다
  async function toggleNotes(next: boolean) {
    if (busy) return;
    setShowNotes(next);
    if (current?.active && !(await save({ active: true, showNotes: next }))) {
      setShowNotes(!next);
    }
  }

  const errorText = error && (
    <p role="alert" className="text-sm text-destructive">
      {error}
    </p>
  );

  if (!current?.active) {
    return (
      <Modal
        title="공유 페이지 만들기"
        description={bucket.title}
        wide
        onClose={onClose}
        footer={
          <>
            <button
              type="button"
              onClick={onClose}
              className={BUTTON_SECONDARY}
            >
              취소
            </button>
            <button
              type="button"
              disabled={busy}
              // 스위치가 보이지 않으면 나중에 쓴 메모가 모르게 공개되지 않도록 끈 채로 시작한다
              onClick={() =>
                void save({
                  active: true,
                  showNotes: noteCount > 0 && showNotes,
                })
              }
              className={BUTTON_PRIMARY}
            >
              {busy ? "시작하는 중…" : "공유 시작하기"}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <p className="text-sm">
            링크를 아는 사람은 로그인 없이 볼 수 있어요.
          </p>
          <div className="grid gap-4 rounded-2xl bg-muted px-4 py-4 sm:grid-cols-2">
            <ScopeList title="보이는 것" items={SHOWN} />
            <ScopeList title="보이지 않는 것" items={HIDDEN} />
          </div>
          {noteCount > 0 && (
            <NotesSwitch
              id={`${id}-notes`}
              checked={showNotes}
              onChange={(next) => void toggleNotes(next)}
              hint={`링크마다 적은 메모 ${noteCount}개가 함께 보여요.`}
            />
          )}
          <p className="text-[13px] text-muted-foreground">
            공유한 뒤에 링크를 넣거나 고치면 공유 페이지도 바로 바뀌어요.
          </p>
          {errorText}
        </div>
      </Modal>
    );
  }

  const address = pageAddress(current.slug);
  return (
    <>
      <Modal
        title="공유 중이에요"
        description={bucket.title}
        wide
        onClose={onClose}
      >
        <div className="flex flex-col gap-5">
          <div className="flex gap-2">
            <label htmlFor={`${id}-address`} className="sr-only">
              공유 주소
            </label>
            <input
              ref={addressField}
              id={`${id}-address`}
              readOnly
              value={displayAddress(address)}
              onFocus={(e) => e.currentTarget.select()}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-border-subtle bg-muted px-3 text-sm focus-visible:focus-ring"
            />
            <CopyAddressButton
              address={address}
              className={`${BUTTON_PRIMARY} shrink-0`}
              onFail={() => {
                addressField.current?.select();
                setError(COPY_FAILED_MESSAGE);
              }}
            />
          </div>
          <NotesSwitch
            id={`${id}-notes`}
            checked={showNotes}
            onChange={(next) => void toggleNotes(next)}
            hint="켜고 끄면 공유 페이지에 바로 반영돼요."
          />
          {errorText}
          <div className="flex items-center justify-between gap-3 border-t border-border-subtle pt-4">
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirming(true)}
              className="min-h-11 rounded-xl px-1 text-sm font-semibold text-destructive focus-visible:focus-ring disabled:opacity-50"
            >
              공유 끄기
            </button>
            <a
              href={`/p/${current.slug}`}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border px-4 text-sm font-semibold focus-visible:focus-ring"
            >
              <LinkIcon name="external" size={16} />
              페이지 열기
            </a>
          </div>
        </div>
      </Modal>
      {confirming && (
        <ConfirmDialog
          title="공유를 끌까요?"
          description="받은 사람도 더는 볼 수 없어요. 다시 켜면 같은 주소로 열려요."
          confirmLabel="공유 끄기"
          busyLabel="끄는 중…"
          onCancel={() => setConfirming(false)}
          onConfirm={async () => {
            if (await save({ active: false, showNotes })) {
              toast("공유를 껐어요");
              onClose();
            }
          }}
        />
      )}
    </>
  );
}

function ScopeList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="text-[13px] font-bold">{title}</h3>
      <ul className="mt-1.5 flex flex-col gap-1 text-sm text-foreground/85">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function NotesSwitch({
  id,
  checked,
  onChange,
  hint,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint: string;
}) {
  return (
    <div>
      <Switch
        id={id}
        spread
        label="버킷 메모도 보이기"
        checked={checked}
        onCheckedChange={onChange}
      />
      <p className="text-[13px] text-muted-foreground">{hint}</p>
    </div>
  );
}
