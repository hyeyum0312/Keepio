#!/usr/bin/env python3
"""버킷 아트워크 — 사진을 재료로 추상 커버를 만든다(2026-11-22).

왜 원본을 그대로 쓰지 않는가
  - 07-BRAND 7장: 구체 사물(꽃·바다·인물)이 보이지 않아야 한다.
  - 인기 사진을 그대로 쓰면 다른 서비스와 같은 그림이 된다. 버킷 커버는
    사용자가 가장 많이 보는 그림이라 고유해야 한다.
  - 인물·로고가 알아보이면 모델 릴리스 문제가 생길 수 있다. 뭉개면 사라진다.

무엇을 하는가 (사진 한 장 → 1200x750 WebP)
  1. 16:10으로 가운데 크롭
  2. 강한 가우시안 블러 — 형체가 사라질 때까지
  3. 듀오톤 — 밝기만 남기고 두 색 사이로 다시 칠한다(주도색 하나 규칙)
  4. 필름 그레인 — 8장 공통 질감
  5. 아주 약한 비네팅 — 이름 글자가 올라가는 아래쪽을 살짝 눌러 준다

사용법
  python3 scripts/make-bucket-art.py 원본폴더 [출력폴더]
  파일 이름의 접두사로 색을 고른다: slate-*.jpg → slate 듀오톤.
  접두사가 없으면 파일 순서대로 PALETTE를 돌아가며 쓴다.
"""

import sys
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter

W, H = 1200, 750
BLUR = 48  # 원본 긴 변 2000px 기준. 더 작으면 비례해 줄인다
GRAIN = 9  # 0~255 중 노이즈 세기

# 어두운 쪽 → 밝은 쪽. 중간 밝기·낮은 채도(07-BRAND v4 중성 톤 규칙)
PALETTE = {
    "slate": ((38, 46, 62), (198, 208, 222)),
    "dusk": ((52, 48, 64), (226, 198, 184)),
    "ink": ((34, 38, 44), (206, 206, 210)),
    "sage": ((48, 60, 50), (204, 214, 196)),
    "clay": ((68, 46, 38), (226, 198, 178)),
    "stone": ((60, 58, 54), (210, 206, 198)),
    "mist": ((62, 70, 86), (214, 218, 226)),
    "teal": ((34, 58, 60), (186, 212, 210)),
}


def duotone(img: Image.Image, dark, light) -> Image.Image:
    gray = img.convert("L")
    ramp = []
    for i in range(256):
        t = i / 255
        ramp.extend(round(dark[c] + (light[c] - dark[c]) * t) for c in range(3))
    return gray.convert("RGB", matrix=None).point(ramp)


def grain(img: Image.Image, amount: int) -> Image.Image:
    import random

    noise = Image.new("L", img.size)
    rnd = random.Random(1234)  # 같은 입력이면 같은 결과
    noise.putdata([128 + rnd.randint(-amount, amount) for _ in range(img.width * img.height)])
    return Image.blend(img, Image.merge("RGB", (noise, noise, noise)), 0.12)


def vignette(img: Image.Image) -> Image.Image:
    mask = Image.new("L", (img.width, img.height), 255)
    grad = Image.linear_gradient("L").resize((img.width, img.height))  # 위 0 → 아래 255
    mask = Image.eval(grad, lambda v: 255 - int(v * 0.22))
    dark = Image.new("RGB", img.size, (0, 0, 0))
    return Image.composite(img, Image.blend(img, dark, 0.22), mask)


def crop_cover(img: Image.Image) -> Image.Image:
    want = W / H
    have = img.width / img.height
    if have > want:  # 너무 넓다 → 좌우를 자른다
        new_w = round(img.height * want)
        box = ((img.width - new_w) // 2, 0, (img.width + new_w) // 2, img.height)
    else:  # 너무 높다 → 위아래를 자른다
        new_h = round(img.width / want)
        box = (0, (img.height - new_h) // 2, img.width, (img.height + new_h) // 2)
    return img.crop(box)


def make(src: Path, dst: Path, tone: str) -> None:
    img = Image.open(src).convert("RGB")
    blur = BLUR * max(img.width, img.height) / 2000
    img = crop_cover(img).resize((W, H), Image.LANCZOS)
    img = img.filter(ImageFilter.GaussianBlur(blur))
    img = duotone(img, *PALETTE[tone])
    img = ImageEnhance.Contrast(img).enhance(1.06)
    img = grain(img, GRAIN)
    img = vignette(img)
    dst.parent.mkdir(parents=True, exist_ok=True)
    img.save(dst, "WEBP", quality=88, method=6)
    print(f"{src.name} → {dst} ({tone})")


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 1
    srcdir = Path(sys.argv[1])
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("apps/web/public/bucket-art")
    files = sorted(p for p in srcdir.iterdir() if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"})
    if not files:
        print(f"{srcdir}에 사진이 없어요.")
        return 1
    tones = list(PALETTE)
    for i, f in enumerate(files):
        tone = next((t for t in tones if f.stem.lower().startswith(t)), tones[i % len(tones)])
        make(f, out / f"{tone}-photo.webp", tone)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
