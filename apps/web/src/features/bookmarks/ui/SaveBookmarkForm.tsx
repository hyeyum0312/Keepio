"use client";

import {
  type SaveBookmarkDto,
  useBookmarksControllerRemove,
  useBookmarksControllerRestore,
  useBookmarksControllerSave,
  useBookmarksControllerUploadThumbnail,
} from "@keepio/api-client";
import { useEffect, useId, useRef, useState } from "react";
import {
  CategoryPicker,
  useCategories,
  useCreateCategory,
  useSetCategoryPinned,
} from "@/features/categories";
import { withEul } from "@/shared/lib/josa";
import { submit } from "@/shared/lib/server-message";
import {
  fieldValue,
  FormError,
  SubmitButton,
  TextField,
} from "@/shared/ui/FormParts";
import { Input } from "@/shared/ui/Input";
import { Label } from "@/shared/ui/Label";
import { Switch } from "@/shared/ui/Switch";
import { useToast } from "@/shared/ui/Toast";
import { useInvalidateBookmarkLists } from "../model/useBookmarkPages";
import { type EntryKind, KIND_LABEL, textKind } from "../lib/entry-kind";
import { IMAGE_ACCEPT, SaveEntryField } from "./SaveEntryField";
import { addTag, TagInput } from "./TagInput";

const ERROR_ID = "save-bookmark-error";
const EXTRA_ID = "save-bookmark-extra";
const MAX_MEMO = 20_000;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
// 서버와 같은 문구(FEAT-010·FEAT-014 오류 표). 항목을 만들기 전에 미리 알린다. 최종 판단은 서버가 한다
const UNSUPPORTED_IMAGE_MESSAGE = "JPG·PNG·WEBP·GIF 이미지만 올릴 수 있어요.";
const IMAGE_TOO_LARGE_MESSAGE = "이미지는 10MB까지 올릴 수 있어요.";
const MEMO_TOO_LONG_MESSAGE = "메모는 20,000자까지 저장할 수 있어요.";
// 제목을 비웠을 때 쓰는 값
const TITLE_HELP: Record<EntryKind, string> = {
  link: "비워 두면 링크의 제목을 써요",
  memo: "비워 두면 첫 줄을 제목으로 써요",
  image: "비워 두면 파일 이름을 써요",
};

type Failure = { message: string; deletedId?: string };

// SAVE-01·FEAT-014. 칸 하나(SaveEntryField)에 링크·글·이미지를 넣으면 종류를 나눠 저장한다.
// FEAT-002 AC-09. 저장하면 목록 맨 위에. 삭제했던 링크면(409 BOOKMARK_DELETED) 서버 문구 + [복구].
// FEAT-010 AC-01: 제목(선택)과 태그(선택)를 함께 보낸다. 입력 중인 태그 글자도 저장할 때 태그로 넣는다.
// LINK-01 시안: 제목·태그는 "추가 정보 입력하기"로 펼친다. 접어도 입력한 값은 남고 함께 저장된다.
// onSaved: 저장(또는 복구)에 성공한 뒤 그 링크 ID로 부르는 콜백(예: 모바일 시트 닫기, 홈 최근 추가한 링크를 그 링크로)
// large: 홈·내 링크 저장 카드·모바일 시트 — 토스 느낌의 채운 칸(회색 면·둥근 16px·56px·글자 17px, 포커스면 초록 테두리) +
// 같은 높이의 둥근 [저장](PC 옆, 모바일 아래 전체 폭). 2026-12-01 사용자 요청(높이 줄이기·토스처럼)
// autoFocus: 열자마자 링크 칸에 커서(내 링크의 [+ 링크 저장]). defaultUrl: 처음 채울 주소(⌘V로 열었을 때)
// onExtraChange: "추가 정보" 스위치를 켜고 끌 때(저장 카드 히어로가 펼친 모양으로 바뀐다, 2026-12-04)
export function SaveBookmarkForm({
  onSaved,
  onExtraChange,
  large = false,
  autoFocus = false,
  defaultUrl,
}: {
  onSaved?: (bookmarkId: string) => void;
  onExtraChange?: (open: boolean) => void;
  large?: boolean;
  autoFocus?: boolean;
  defaultUrl?: string;
} = {}) {
  const save = useBookmarksControllerSave();
  const restore = useBookmarksControllerRestore();
  const invalidate = useInvalidateBookmarkLists();
  // 저장·복구 결과 토스트(2026-12-04 사용자 요청). 칸 아래 오류 문구·[복구]는 그대로 둔다
  const toast = useToast();
  const upload = useBookmarksControllerUploadThumbnail();
  const remove = useBookmarksControllerRemove();
  const formRef = useRef<HTMLFormElement>(null);
  const [text, setText] = useState(defaultUrl ?? "");
  const [image, setImage] = useState<{ file: File; preview: string } | null>(
    null,
  );
  const [failure, setFailure] = useState<Failure | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [extraOpen, setExtraOpenState] = useState(false);
  const setExtraOpen = (open: boolean) => {
    setExtraOpenState(open);
    onExtraChange?.(open);
  };
  // FEAT-008 AC-18: 저장하면서 넣을 카테고리(large 폼만). 없으면 미분류
  const [categoryId, setCategoryId] = useState<string | null>(null);

  // 종류는 넣은 것을 보고 정한다(FEAT-014 AC-01). 이미지가 있으면 이미지
  const kind: EntryKind | null = image ? "image" : textKind(text);
  const tooLong = kind === "memo" && text.trim().length > MAX_MEMO;
  const titleHelp = TITLE_HELP[kind ?? "link"];
  const pending = save.isPending || upload.isPending || remove.isPending;

  // 미리보기 주소는 바꾸거나 화면을 떠날 때 돌려준다
  const previewUrl = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    },
    [],
  );
  function chooseImage(file: File | null) {
    setFailure(null);
    if (file && !IMAGE_ACCEPT.split(",").includes(file.type)) {
      setFailure({ message: UNSUPPORTED_IMAGE_MESSAGE });
      return;
    }
    if (file && file.size > MAX_IMAGE_BYTES) {
      setFailure({ message: IMAGE_TOO_LARGE_MESSAGE });
      return;
    }
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = file ? URL.createObjectURL(file) : null;
    setImage(file ? { file, preview: previewUrl.current! } : null);
    // 글 칸이 미리보기로(또는 반대로) 바뀌며 포커스를 잃는다. 다음에 할 일로 옮긴다
    requestAnimationFrame(() =>
      formRef.current
        ?.querySelector<HTMLElement>(file ? "button[type=submit]" : "textarea")
        ?.focus(),
    );
  }

  // 이미지는 항목을 만든 뒤 파일을 올린다. 올리지 못하면 만든 항목을 지운다(AC-04, 서버가 휴지통 없이 지운다)
  async function uploadImage(id: string, file: File) {
    const r = await submit(
      () => upload.mutateAsync({ id, data: { file } }),
      (res) => res.status === 200,
    );
    if (r.ok) return null;
    await submit(
      () => remove.mutateAsync({ id }),
      (res) => res.status === 204,
    );
    return r.message;
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!kind || tooLong || pending) return;
    const form = event.currentTarget;
    setFailure(null);
    const data = new FormData(form);
    const title =
      fieldValue(data, "title").trim() || (image ? imageTitle(image.file) : "");
    const allTags = addTag(tags, tagDraft);
    setTags(allTags);
    setTagDraft("");
    const content: SaveBookmarkDto =
      kind === "link"
        ? // 링크는 종류를 보내지 않는다(서버 기본값)
          { url: text.trim() }
        : kind === "memo"
          ? { kind, body: text }
          : { kind };
    const r = await submit(
      () =>
        save.mutateAsync({
          data: {
            ...content,
            ...(title ? { title } : {}),
            ...(allTags.length > 0 ? { tags: allTags } : {}),
            ...(large && categoryId ? { categoryId } : {}),
          },
        }),
      (res) => res.status === 201 || res.status === 200,
    );
    // isSuccess가 201·200만 통과시킨다. 본문(저장된 항목) 타입을 좁히려고 상태를 다시 본다
    const saved =
      r.ok && (r.res.status === 201 || r.res.status === 200)
        ? r.res.data
        : null;
    if (r.ok && saved && image) {
      const message = await uploadImage(saved.id, image.file);
      if (message) {
        toast(message, "error");
        setFailure({ message });
        return;
      }
    }
    if (r.ok) {
      form.reset();
      setText("");
      if (image) chooseImage(null);
      setTags([]);
      setCategoryId(null);
      // 저장 카드는 다시 접어 다음 링크를 바로 붙여 넣게 한다
      if (large) setExtraOpen(false);
      await invalidate();
      if (saved) onSaved?.(saved.id);
      // 201 새로 저장, 200 이미 있던 링크(FEAT-001 AC-02)
      // 이미 있던 링크는 노란 경고 아이콘(2026-12-04 사용자 요청)
      if (r.res.status === 201)
        toast(`${withEul(KIND_LABEL[kind])} 저장했어요.`);
      else toast("이미 저장한 링크예요.", "warning");
      return;
    }
    toast(r.message, "error");
    // 복구 대상 ID는 서버가 준다(D-01). 분기는 code로만(ADR-009)
    const deletedId =
      r.res?.status === 409 && r.res.data.code === "BOOKMARK_DELETED"
        ? r.res.data.bookmarkId
        : undefined;
    setFailure({ message: r.message, deletedId });
  }

  async function onRestore(id: string) {
    const r = await submit(
      () => restore.mutateAsync({ id }),
      (res) => res.status === 200,
    );
    if (r.ok) {
      setFailure(null);
      await invalidate();
      if (r.res.status === 200) onSaved?.(r.res.data.id);
      toast("링크를 복구했어요.");
    } else {
      setFailure({ message: r.message });
      toast(r.message, "error");
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-3"
    >
      <div
        className={
          large
            ? // 모바일은 줄을 풀어(contents) [저장]을 폼 맨 아래로 보낸다(추가 정보를 펼친 채 저장하기 쉽게, 2026-12-01)
              "contents md:flex md:max-w-[720px] md:flex-row md:items-start md:gap-2"
            : "flex items-start gap-2"
        }
      >
        <SaveEntryField
          text={text}
          onTextChange={setText}
          image={image}
          onImage={chooseImage}
          kind={kind}
          disabled={pending}
          invalid={!!failure || tooLong}
          describedBy={failure || tooLong ? ERROR_ID : undefined}
          autoFocus={autoFocus}
        />
        {/* 링크 입력칸이 폭을 차지하도록 버튼은 내용 폭(기본 폭 100%가 입력칸을 찌그러뜨렸다) */}
        <SubmitButton
          tone="save"
          pending={pending}
          disabled={!kind || tooLong}
          className={
            large
              ? "h-14! rounded-2xl! text-[17px]! font-bold! max-md:order-last md:h-10! md:w-auto! md:shrink-0 md:rounded-full! md:px-6 md:text-sm!"
              : "w-auto! shrink-0 px-5 md:px-7 md:text-sm"
          }
        >
          {pending ? "저장 중…" : "저장"}
        </SubmitButton>
      </div>
      {/* 2026-12-04: 펼침 단추 → 스위치(사용자 요청, Radix Switch). 켜면 제목·카테고리·태그 칸이 보인다 */}
      <div className="-my-2 flex">
        <Switch
          id={`${EXTRA_ID}-switch`}
          label="추가 정보 입력하기 (선택)"
          checked={extraOpen}
          onCheckedChange={setExtraOpen}
          controls={EXTRA_ID}
        />
      </div>
      {/* 접어도 DOM에 남겨 입력값을 지킨다(hidden이라 화면·보조기기에서는 빠진다) */}
      {/* 2026-12-04: 링크 칸과 같은 폭(PC 720px)·같은 모양으로 통일(사용자 요청) */}
      <div
        id={EXTRA_ID}
        hidden={!extraOpen}
        className={`flex flex-col gap-3 ${large ? "md:max-w-[720px]" : ""}`}
      >
        {large ? (
          // 토스 느낌의 채운 칸(2026-12-01): 링크 칸과 같은 회색 둥근 칸, 라벨은 위에 작게. PC는 링크 칸처럼 40px 알약(2026-12-04)
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="field-title">
              제목{" "}
              <span className="font-normal text-muted-foreground">(선택)</span>
            </Label>
            <Input
              variant="save"
              id="field-title"
              name="title"
              type="text"
              aria-describedby="field-title-help"
              placeholder={titleHelp}
            />
            <p id="field-title-help" className="sr-only">
              {titleHelp}
            </p>
          </div>
        ) : (
          <TextField
            label="제목 (선택)"
            compact
            name="title"
            hasError={false}
            helpText={titleHelp}
          />
        )}
        {large && (
          <SaveCategoryField value={categoryId} onChange={setCategoryId} />
        )}
        <TagInput
          value={tags}
          onChange={setTags}
          draft={tagDraft}
          onDraftChange={setTagDraft}
          filled={large}
        />
      </div>
      <FormError
        message={failure?.message ?? (tooLong ? MEMO_TOO_LONG_MESSAGE : null)}
        id={ERROR_ID}
      />
      {failure?.deletedId && (
        <button
          type="button"
          onClick={() => onRestore(failure.deletedId!)}
          disabled={restore.isPending}
          className="self-start rounded border px-3 py-1 text-sm disabled:opacity-50"
        >
          복구
        </button>
      )}
    </form>
  );
}

// 붙여 넣은 캡처의 이름은 늘 image.png라 제목으로 쓸모가 없다. 비워 두면 "이미지"로 보인다
function imageTitle(file: File): string {
  return /^image\.\w+$/i.test(file.name) ? "" : file.name.slice(0, 500);
}

// FEAT-008 AC-18. 저장 폼의 카테고리 칸(토스 느낌 채운 칸). 카테고리 목록은 이 칸이 있을 때만 받는다
function SaveCategoryField({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (categoryId: string | null) => void;
}) {
  const categories = useCategories();
  const createCategory = useCreateCategory();
  const setPinned = useSetCategoryPinned();
  const labelId = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm font-medium text-muted-foreground">
        카테고리 <span className="font-normal">(선택)</span>
      </span>
      <CategoryPicker
        variant="filled"
        labelledBy={labelId}
        value={value}
        categories={categories.data?.items ?? []}
        onSelect={onChange}
        onClear={() => onChange(null)}
        onCreate={createCategory}
        onPin={(id, pinned) => void setPinned(id, pinned)}
      />
    </div>
  );
}
