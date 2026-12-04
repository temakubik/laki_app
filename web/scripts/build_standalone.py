#!/usr/bin/env python3
"""Build a self-contained single-file HTML bundle of Lapka from dist/ and public/images/."""

import base64
import glob
import html
import io
import os
import re
from pathlib import Path
from PIL import Image

WEB_DIR = Path(__file__).resolve().parent.parent
DIST_DIR = WEB_DIR / "dist"
PUBLIC_IMAGES_DIR = WEB_DIR / "public" / "images"
OUT_DIR = WEB_DIR / "dist-standalone"
OUT_FILE = OUT_DIR / "lapka.html"


def to_rgb(img: Image.Image) -> Image.Image:
    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        rgba = img.convert("RGBA")
        bg = Image.new("RGBA", rgba.size, (250, 247, 242, 255))
        bg.paste(rgba, mask=rgba.split()[3])
        return bg.convert("RGB")
    if img.mode != "RGB":
        return img.convert("RGB")
    return img


def encode_jpeg_data_url(
    src_path: Path,
    *,
    max_width: int | None = None,
    square_size: int | None = None,
    quality: int = 82,
) -> str:
    with Image.open(src_path) as raw_img:
        img = to_rgb(raw_img)
        if square_size is not None:
            img = img.resize((square_size, square_size), Image.Resampling.LANCZOS)
        elif max_width is not None and img.width > max_width:
            ratio = max_width / float(img.width)
            new_height = max(1, round(img.height * ratio))
            img = img.resize((max_width, new_height), Image.Resampling.LANCZOS)

        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=quality, optimize=True)
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        return f"data:image/jpeg;base64,{b64}"


def single_glob(pattern: Path) -> Path:
    matches = sorted(glob.glob(str(pattern)))
    if len(matches) != 1:
        raise RuntimeError(f"Expected 1 file for {pattern}, found {len(matches)}: {matches}")
    return Path(matches[0])


def main() -> None:
    css_path = single_glob(DIST_DIR / "assets" / "index-*.css")
    js_path = single_glob(DIST_DIR / "assets" / "index-*.js")
    favicon_path = DIST_DIR / "favicon.svg"

    css_text = css_path.read_text(encoding="utf-8")
    js_text = js_path.read_text(encoding="utf-8")
    favicon_bytes = favicon_path.read_bytes()
    favicon_b64 = base64.b64encode(favicon_bytes).decode("ascii")

    if "</style" in css_text.lower():
        raise RuntimeError("Unexpected </style tag in compiled CSS")

    image_specs = [
        ("./images/hero-dog-training.png", PUBLIC_IMAGES_DIR / "hero-dog-training.png", {"max_width": 760}),
        ("./images/avatar-dog.png", PUBLIC_IMAGES_DIR / "avatar-dog.png", {"square_size": 224}),
        ("./images/avatar-cat.png", PUBLIC_IMAGES_DIR / "avatar-cat.png", {"square_size": 224}),
        ("./images/avatar-other.png", PUBLIC_IMAGES_DIR / "avatar-other.png", {"square_size": 224}),
    ]

    for js_key, img_path, resize_kwargs in image_specs:
        if not img_path.is_file():
            raise FileNotFoundError(f"Missing image asset: {img_path}")
        occurrences = js_text.count(js_key)
        if occurrences < 1:
            raise RuntimeError(f"Expected at least 1 occurrence of {js_key} in {js_path.name}")
        data_url = encode_jpeg_data_url(img_path, quality=82, **resize_kwargs)
        js_text = js_text.replace(js_key, data_url)
        print(f"Inlined {js_key} ({occurrences}x) -> {len(data_url) // 1024} KB data URL")

    safe_js = re.sub(r"</script", r"<\\/script", js_text, flags=re.IGNORECASE)

    description = html.escape(
        "Лапка — умный дневник дрессировки собак, кошек и других питомцев: "
        "пошаговые упражнения, программы занятий, кликер и отслеживание прогресса.",
        quote=True,
    )

    standalone_html = (
        "<!doctype html>\n"
        '<html lang="ru">\n'
        "  <head>\n"
        '    <meta charset="UTF-8" />\n'
        '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n'
        '    <meta name="theme-color" content="#265E46" />\n'
        f'    <meta name="description" content="{description}" />\n'
        "    <title>Лапка — Дневник и программы дрессировки животных</title>\n"
        f'    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,{favicon_b64}" />\n'
        f"    <style>{css_text}</style>\n"
        "  </head>\n"
        "  <body>\n"
        '    <div id="root"></div>\n'
        "    <script>(function(){\n"
        f"{safe_js}\n"
        "})();</script>\n"
        "<!-- lapka-standalone-ready -->\n"
        "  </body>\n"
        "</html>\n"
    )

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(standalone_html, encoding="utf-8")
    size_kb = OUT_FILE.stat().st_size / 1024.0
    print(f"Created standalone bundle: {OUT_FILE} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
