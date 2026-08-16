#!/usr/bin/env python3
"""fairy studio 图像生成 CLI。

本文件由 Codex 维护(见 AGENTS.md 第 2 节)。studio/ 下的设计代理只通过
下面的 CLI 契约调用,不依赖内部实现 —— 改契约需同步更新 AGENTS.md 第 3 节。

    generate.py --prompt TEXT --out PATH [--ref IMG]... [-n N] [--dry-run]

退出码: 0 成功 / 2 参数错误 / 3 缺少凭证 / 4 上游 API 错误

每张图旁边会写一个同名 .json 边车,记录 prompt / model / refs / 时间戳。
设计空间的可复现性靠它 —— dry-run 阶段积累的边车,补上 key 后可批量重跑。
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import ssl
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

DEFAULT_MODEL = os.environ.get("GEMINI_IMAGE_MODEL", "gemini-2.5-flash-image")
API_ROOT = "https://generativelanguage.googleapis.com/v1beta/models"
MIME_BY_SUFFIX = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
}


def load_dotenv(path: Path) -> None:
    """把 .env 读进 os.environ(不覆盖已存在的变量)。"""
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        os.environ.setdefault(key.strip(), value.strip().strip("\"'"))


def die(code: int, message: str) -> None:
    print(f"generate.py: {message}", file=sys.stderr)
    raise SystemExit(code)


def encode_ref(path: Path) -> dict:
    mime = MIME_BY_SUFFIX.get(path.suffix.lower())
    if mime is None:
        die(2, f"参考图格式不支持: {path} (支持 png/jpg/webp)")
    return {
        "inlineData": {
            "mimeType": mime,
            "data": base64.b64encode(path.read_bytes()).decode("ascii"),
        }
    }


def call_gemini(prompt: str, refs: list[Path], model: str, api_key: str) -> bytes:
    """调用 Gemini 生成/编辑一张图,返回图片字节。"""
    parts: list[dict] = [{"text": prompt}]
    parts.extend(encode_ref(ref) for ref in refs)
    payload = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {"responseModalities": ["IMAGE"]},
    }

    request = urllib.request.Request(
        f"{API_ROOT}/{model}:generateContent",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )

    try:
        with urllib.request.urlopen(
            request, timeout=180, context=ssl.create_default_context()
        ) as response:
            body = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace")[:800]
        die(4, f"API 返回 {exc.code}: {detail}")
    except urllib.error.URLError as exc:
        die(4, f"网络请求失败: {exc.reason}")

    candidates = body.get("candidates") or []
    if not candidates:
        die(4, f"响应里没有 candidates,可能被安全策略拦截: {json.dumps(body)[:500]}")

    for part in candidates[0].get("content", {}).get("parts", []):
        blob = part.get("inlineData") or part.get("inline_data")
        if blob and blob.get("data"):
            return base64.b64decode(blob["data"])

    finish = candidates[0].get("finishReason", "unknown")
    die(4, f"响应里没有图片数据 (finishReason={finish})")
    raise AssertionError("unreachable")


def write_sidecar(image_path: Path, prompt: str, refs: list[Path], model: str,
                  dry_run: bool) -> None:
    sidecar = {
        "prompt": prompt,
        "model": model,
        "refs": [str(ref) for ref in refs],
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "dry_run": dry_run,
    }
    image_path.with_suffix(".json").write_text(
        json.dumps(sidecar, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def numbered(path: Path, index: int, total: int) -> Path:
    if total == 1:
        return path
    return path.with_name(f"{path.stem}-{index + 1:02d}{path.suffix}")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="fairy studio 图像生成 CLI",
        epilog="契约定义在 AGENTS.md 第 3 节,改动需同步。",
    )
    parser.add_argument("--prompt", required=True, help="英文提示词")
    parser.add_argument("--out", required=True, type=Path, help="输出路径 (.png)")
    parser.add_argument("--ref", action="append", default=[], type=Path,
                        help="参考图,可重复;用于图生图与风格保持")
    parser.add_argument("-n", type=int, default=1, help="生成张数,默认 1")
    parser.add_argument("--model", default=DEFAULT_MODEL, help=f"默认 {DEFAULT_MODEL}")
    parser.add_argument("--dry-run", action="store_true",
                        help="不调 API,只写边车与占位,用于无 key 时跑通流程")
    args = parser.parse_args()

    if args.n < 1:
        die(2, "-n 必须 >= 1")
    for ref in args.ref:
        if not ref.is_file():
            die(2, f"参考图不存在: {ref}")

    args.out.parent.mkdir(parents=True, exist_ok=True)

    if args.dry_run:
        for i in range(args.n):
            target = numbered(args.out, i, args.n)
            write_sidecar(target, args.prompt, args.ref, args.model, dry_run=True)
            print(f"[dry-run] 已记录提示词 -> {target.with_suffix('.json')}")
        print("[dry-run] 未生成图片。配置 API key 后重跑即可补齐。")
        return 0

    load_dotenv(Path(__file__).resolve().parent / ".env")
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        die(3, "缺少 GEMINI_API_KEY。参考 tools/imagegen/.env.example 配置,"
               "或先用 --dry-run 跑通流程。")

    for i in range(args.n):
        target = numbered(args.out, i, args.n)
        image = call_gemini(args.prompt, args.ref, args.model, api_key)
        target.write_bytes(image)
        write_sidecar(target, args.prompt, args.ref, args.model, dry_run=False)
        print(f"已生成 -> {target}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
