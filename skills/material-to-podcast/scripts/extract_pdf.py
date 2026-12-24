"""PDF extraction uses pypdf's mature PDF/font handling; the runner stays Node/std-lib."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "local" / "python"))
try:
    from pypdf import PdfReader
except ImportError:
    raise SystemExit("PDF支持缺少pypdf；安装到本Skill的local/python，或先用现有PDF工具提取文本。")

reader = PdfReader(sys.argv[1])
texts = [page.extract_text() or "" for page in reader.pages]
if not any(text.strip() for text in texts):
    raise SystemExit("PDF没有可提取的文本层，需要OCR；未将页码当作正文。")
print("\n\n".join(f"[第{i + 1}页]\n{text}" for i, text in enumerate(texts)))
