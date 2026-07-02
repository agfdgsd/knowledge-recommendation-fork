from __future__ import annotations

from dataclasses import dataclass
from difflib import SequenceMatcher
from pathlib import Path
import json
import re
import xml.etree.ElementTree as ET
import zipfile
from typing import Sequence


PPT_NS = "http://schemas.openxmlformats.org/drawingml/2006/main"
PLACEHOLDER_IMAGE = "/ppt-placeholder.svg"


@dataclass(frozen=True)
class PageSpec:
    raw: str
    pages: tuple[int, ...]


@dataclass(frozen=True)
class SlideText:
    page: int
    lines: tuple[str, ...]


def find_workspace_file(filename: str) -> Path:
    """Find a workspace file in the project root or its parent directory."""

    here = Path(__file__).resolve().parent
    for candidate in (here / filename, here.parent / filename):
        if candidate.exists():
            return candidate
    raise FileNotFoundError(f"Could not find workspace file: {filename}")


def clean_text(value: object) -> str:
    if value is None:
        return ""
    text = str(value).replace("\u3000", " ").strip()
    text = re.sub(r"\s+", " ", text)
    return text


def normalize_text(value: object) -> str:
    text = clean_text(value).lower()
    return re.sub(r"[\s\W_]+", "", text)


def parse_page_spec(value: object) -> PageSpec:
    text = clean_text(value)
    if not text:
        return PageSpec(raw="", pages=())

    numbers = [int(x) for x in re.findall(r"\d+", text)]
    if not numbers:
        return PageSpec(raw=text, pages=())

    if "-" in text and len(numbers) >= 2:
        start, end = numbers[0], numbers[1]
        if start > end:
            start, end = end, start
        return PageSpec(raw=text, pages=tuple(range(start, end + 1)))

    return PageSpec(raw=text, pages=tuple(numbers))


def load_slide_texts(ppt_path: Path) -> dict[int, SlideText]:
    slides: dict[int, SlideText] = {}
    with zipfile.ZipFile(ppt_path) as archive:
        slide_names = sorted(
            (
                name
                for name in archive.namelist()
                if name.startswith("ppt/slides/slide") and name.endswith(".xml")
            ),
            key=lambda name: int(re.search(r"slide(\d+)\.xml", name).group(1)),
        )

        for slide_name in slide_names:
            page_number = int(re.search(r"slide(\d+)\.xml", slide_name).group(1))
            root = ET.fromstring(archive.read(slide_name))
            lines: list[str] = []
            for para in root.iter(f"{{{PPT_NS}}}p"):
                parts = [node.text for node in para.iter(f"{{{PPT_NS}}}t") if node.text]
                line = clean_text("".join(parts))
                if not line:
                    continue
                if re.fullmatch(r"\d+", line):
                    continue
                lines.append(line)
            slides[page_number] = SlideText(page=page_number, lines=tuple(lines))

    return slides


def score_text(text: str, keyword: str) -> float:
    text_norm = normalize_text(text)
    keyword_norm = normalize_text(keyword)
    if not text_norm or not keyword_norm:
        return 0.0

    if keyword_norm in text_norm or text_norm in keyword_norm:
        return 1.0

    seq_score = SequenceMatcher(None, text_norm, keyword_norm).ratio()
    text_chars = set(text_norm)
    keyword_chars = set(keyword_norm)
    overlap_count = len(text_chars & keyword_chars)
    keyword_recall = overlap_count / len(keyword_chars)
    text_precision = overlap_count / len(text_chars)
    if keyword_recall + text_precision:
        harmonic_mean = 2 * keyword_recall * text_precision / (keyword_recall + text_precision)
    else:
        harmonic_mean = 0.0
    return max(seq_score, keyword_recall, harmonic_mean)


def score_line_against_keywords(text: str, keywords: Sequence[str]) -> float:
    scores = [score_text(text, keyword) for keyword in keywords if clean_text(keyword)]
    return max(scores, default=0.0)


def score_slide(slide: SlideText, keywords: Sequence[str]) -> float:
    line_scores = sorted(
        (score_line_against_keywords(line, keywords) for line in slide.lines),
        reverse=True,
    )
    return sum(line_scores[:3])


def pick_best_slide(slides: Sequence[SlideText], keywords: Sequence[str]) -> SlideText | None:
    best_slide: SlideText | None = None
    best_score = -1.0
    for slide in slides:
        score = score_slide(slide, keywords)
        if score > best_score:
            best_score = score
            best_slide = slide
    return best_slide


def select_relevant_lines(lines: Sequence[str], keywords: Sequence[str], max_lines: int = 3) -> list[str]:
    scored: list[tuple[int, str, float]] = []
    for index, line in enumerate(lines):
        score = score_line_against_keywords(line, keywords)
        if score > 0:
            scored.append((index, line, score))

    if not scored:
        return [line for line in lines[:max_lines] if line]

    scored.sort(key=lambda item: (item[2], -item[0]), reverse=True)
    chosen_indexes = sorted({index for index, _, score in scored if score >= 0.35} or {scored[0][0]})
    if not chosen_indexes:
        chosen_indexes = [scored[0][0]]

    chosen_lines = [lines[index] for index in chosen_indexes if index < len(lines)]

    if len(chosen_lines) == 1:
        best_index = chosen_indexes[0]
        if best_index + 1 < len(lines):
            next_line = lines[best_index + 1]
            if next_line and next_line not in chosen_lines:
                chosen_lines.append(next_line)

    return chosen_lines[:max_lines]


def build_card_content(
    slide_texts: dict[int, SlideText],
    page_spec: PageSpec,
    title: str,
    keywords: Sequence[str],
    max_lines: int = 3,
) -> dict[str, object]:
    candidate_pages = [slide_texts[page] for page in page_spec.pages if page in slide_texts]
    if not candidate_pages:
        return {
            "title": title,
            "content": "",
            "images": [PLACEHOLDER_IMAGE],
            "sourcePage": page_spec.raw,
            "sourcePages": list(page_spec.pages),
        }

    best_slide = pick_best_slide(candidate_pages, keywords) or candidate_pages[0]
    relevant_lines = select_relevant_lines(best_slide.lines, keywords, max_lines=max_lines)
    content = "\n".join(relevant_lines).strip()

    return {
        "title": title,
        "content": content,
        "images": [PLACEHOLDER_IMAGE],
        "sourcePage": page_spec.raw,
        "sourcePages": [best_slide.page],
        "sourceText": content,
    }


def load_curated_cards(path: Path) -> list[dict[str, object]]:
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8") as handle:
        data = json.load(handle)
    if not isinstance(data, list):
        raise ValueError(f"Curated knowledge cards must be a list: {path}")
    return data


def normalize_match_value(value: object) -> str:
    return re.sub(r"\s+", "", clean_text(value))


def curated_entry_matches(recommendation: dict[str, object], entry: dict[str, object]) -> bool:
    card_content = recommendation.get("cardContent", {})
    if not isinstance(card_content, dict):
        card_content = {}

    values = {
        "scenario": recommendation.get("scenario", ""),
        "knowledgePoint": recommendation.get("knowledgePoint", ""),
        "trainingTheme": recommendation.get("trainingTheme", ""),
        "questionId": recommendation.get("questionId", ""),
        "questionText": recommendation.get("questionText", ""),
        "optionText": recommendation.get("optionText", ""),
        "explanation": recommendation.get("explanation", ""),
        "activityId": recommendation.get("activityId", ""),
        "activityType": recommendation.get("activityType", ""),
        "activityIssue": recommendation.get("activityIssue", ""),
        "trainingContent": recommendation.get("trainingContent", ""),
        "mappingIssue": recommendation.get("mappingIssue", ""),
        "sourcePage": card_content.get("sourcePage", ""),
    }

    matches = entry.get("matches", [])
    if not isinstance(matches, list):
        return False

    for match in matches:
        if not isinstance(match, dict):
            continue
        is_match = True
        for field, expected in match.items():
            expected_values = expected if isinstance(expected, list) else [expected]
            if normalize_match_value(values.get(field, "")) not in {
                normalize_match_value(value) for value in expected_values
            }:
                is_match = False
                break
        if is_match:
            return True
    return False


def format_curated_content(entry: dict[str, object]) -> str:
    source_context = clean_text(entry.get("sourceContext", ""))
    ppt_original = entry.get("pptOriginal", [])
    employee_card = entry.get("employeeCard", [])

    original_lines = [clean_text(line) for line in ppt_original if clean_text(line)]
    employee_lines = [clean_text(line) for line in employee_card if clean_text(line)]

    sections: list[str] = []
    if source_context:
        sections.append(f"PPT原文摘录（{source_context}）：")
    else:
        sections.append("PPT原文摘录：")
    sections.extend(f"- {line}" for line in original_lines)

    sections.append("")
    sections.append("员工提示：")
    sections.extend(f"- {line}" for line in employee_lines)

    return "\n".join(sections).strip()


def apply_curated_card_content(
    recommendation: dict[str, object],
    curated_cards: Sequence[dict[str, object]],
) -> bool:
    matched_entry = next(
        (entry for entry in curated_cards if curated_entry_matches(recommendation, entry)),
        None,
    )

    card_content = recommendation.setdefault("cardContent", {})
    if not isinstance(card_content, dict):
        card_content = {}
        recommendation["cardContent"] = card_content

    if matched_entry is None:
        card_content["curationStatus"] = "unmatched"
        return False

    curated_id = clean_text(matched_entry.get("id", ""))
    configured_images = matched_entry.get("images", [])
    if isinstance(configured_images, list):
        images = [clean_text(image) for image in configured_images if clean_text(image)]
    else:
        images = []
    if not images and curated_id:
        images = [f"/ppt-snippets/{curated_id}.png"]
    if not images:
        images = [PLACEHOLDER_IMAGE]

    source_page = clean_text(matched_entry.get("sourcePage", card_content.get("sourcePage", "")))
    page_spec = parse_page_spec(source_page)
    ppt_original = [
        clean_text(line)
        for line in matched_entry.get("pptOriginal", [])
        if clean_text(line)
    ]
    employee_card = [
        clean_text(line)
        for line in matched_entry.get("employeeCard", [])
        if clean_text(line)
    ]

    card_content.update(
        {
            "content": format_curated_content(matched_entry),
            "images": images,
            "sourcePage": source_page,
            "sourcePages": list(page_spec.pages),
            "sourceText": "\n".join(ppt_original),
            "sourceContext": clean_text(matched_entry.get("sourceContext", "")),
            "pptOriginal": ppt_original,
            "employeeCard": employee_card,
            "curationStatus": "curated",
            "curatedId": curated_id,
        }
    )
    return True
