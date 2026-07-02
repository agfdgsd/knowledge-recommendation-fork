from __future__ import annotations

from collections import defaultdict
from datetime import datetime
from pathlib import Path
import json
import re
import uuid

import pandas as pd

from ppt_card_builder import (
    apply_curated_card_content,
    build_card_content,
    clean_text,
    find_workspace_file,
    load_curated_cards,
    load_slide_texts,
    normalize_text,
    parse_page_spec,
    score_line_against_keywords,
)


def clean_cell(value: object) -> str:
    text = clean_text(value)
    if not text:
        return ""
    if text.lower() in {"nan", "n/a", "none"}:
        return ""
    if text in {"无", "-", "—"}:
        return ""
    return text


def normalize_issue_text(value: object) -> str:
    text = clean_cell(value)
    if not text:
        return ""
    text = re.sub(r"^Operation gap\s*\d*\s*[:：]\s*", "", text, flags=re.IGNORECASE)
    text = text.replace("照片显示", "").strip()
    if text.startswith("同时段存在多笔餐费报销") and "未实际发生用餐" in text:
        return "同时段存在多笔餐费报销，存在未实际发生用餐的会议"
    return text


def find_column(columns: list[str], *needles: str) -> str:
    for column in columns:
        if all(needle in column for needle in needles):
            return column
    raise KeyError(f"Could not find column matching: {needles}")


def build_exam_lookup(df_source: pd.DataFrame) -> dict[str, list[tuple[str, object]]]:
    columns = [clean_text(col) if clean_text(col) else f"unnamed_{idx}" for idx, col in enumerate(df_source.columns)]
    df_source = df_source.copy()
    df_source.columns = columns

    kp_col = find_column(columns, "合规知识点")
    page_col = find_column(columns, "页码")

    lookup: dict[str, list[tuple[str, object]]] = defaultdict(list)
    for _, row in df_source.iterrows():
        kp = clean_cell(row[kp_col])
        if not kp:
            continue
        page_spec = parse_page_spec(row[page_col])
        if not page_spec.pages:
            continue
        lookup[normalize_text(kp)].append((kp, page_spec))

    return lookup


def find_exam_candidates(knowledge_point: str, lookup: dict[str, list[tuple[str, object]]]) -> list[tuple[str, object]]:
    norm_kp = normalize_text(knowledge_point)
    if norm_kp in lookup:
        return lookup[norm_kp]

    return []


def choose_best_card(
    slide_texts: dict[int, object],
    page_specs: list[object],
    title: str,
    keywords: list[str],
    fallback_content: str = "",
) -> dict[str, object]:
    best_card: dict[str, object] | None = None
    best_score = -1.0

    for page_spec in page_specs:
        card = build_card_content(slide_texts, page_spec, title, keywords)
        score = score_line_against_keywords(card.get("content", ""), keywords + [title])
        if not card.get("content"):
            score -= 0.2
        if score > best_score:
            best_card = card
            best_score = score

    if best_card is None:
        best_card = {
            "title": title,
            "content": fallback_content,
            "images": [],
            "sourcePage": "",
            "sourcePages": [],
            "sourceText": fallback_content,
        }
    elif not clean_cell(best_card.get("content", "")) and fallback_content:
        best_card["content"] = fallback_content
        best_card["sourceText"] = fallback_content

    return best_card


def find_issue_rows(df_mapping: pd.DataFrame, error_val: str) -> pd.DataFrame:
    columns = [clean_text(col) if clean_text(col) else f"unnamed_{idx}" for idx, col in enumerate(df_mapping.columns)]
    df_mapping = df_mapping.copy()
    df_mapping.columns = columns

    issue_col = find_column(columns, "已发现的不合规行为")
    normalized_error = normalize_issue_text(error_val)
    raw_error = clean_cell(error_val)

    exact_matches = df_mapping[
        df_mapping[issue_col].apply(
            lambda value: normalize_issue_text(value) == normalized_error
            or clean_cell(value) == raw_error
            or normalize_text(value) == normalize_text(raw_error)
        )
    ]
    if not exact_matches.empty:
        return exact_matches

    return df_mapping.iloc[0:0]


def process_exam_data(
    df_exam: pd.DataFrame,
    slide_texts: dict[int, object],
    exam_lookup: dict[str, list[tuple[str, object]]],
    pushed_at: str,
) -> list[dict[str, object]]:
    recommendations: list[dict[str, object]] = []
    score_col = find_column([clean_text(col) for col in df_exam.columns], "得分")

    failed_exam = df_exam[pd.to_numeric(df_exam[score_col], errors="coerce").fillna(0) == 0].copy()

    for _, row in failed_exam.iterrows():
        employee_id = clean_cell(row["员工ID"])
        knowledge_point = clean_cell(row["考点"])
        training_theme = clean_cell(row["薄弱主题"])
        question = clean_cell(row["问题内容"])
        option_text = clean_cell(row["题目选项内容"])
        explanation = clean_cell(row["选项解析"])

        lookup_candidates = find_exam_candidates(knowledge_point, exam_lookup)
        page_specs = [page_spec for _, page_spec in lookup_candidates] or [parse_page_spec("")]
        keywords = [knowledge_point, training_theme, question, option_text, explanation]
        card_title = f"合规要点：{knowledge_point}" if knowledge_point else "合规要点"
        card_content = choose_best_card(
            slide_texts=slide_texts,
            page_specs=page_specs,
            title=card_title,
            keywords=[keyword for keyword in keywords if keyword],
            fallback_content=explanation,
        )

        recommendations.append(
            {
                "id": str(uuid.uuid4()),
                "employeeId": employee_id,
                "scenario": "合规考试",
                "questionId": clean_cell(row["题目ID"]),
                "questionText": question,
                "optionText": option_text,
                "explanation": explanation,
                "userAnswer": clean_cell(row["用户答案"]),
                "correctAnswer": clean_cell(row["正确选项"]),
                "errorDescription": (
                    f"在合规考试中，题目：{question} 回答错误。"
                    f"您的答案是 '{clean_cell(row['用户答案'])}'，正确答案应是 '{clean_cell(row['正确选项'])}'。"
                ),
                "knowledgePoint": knowledge_point,
                "trainingTheme": training_theme,
                "pushedAt": pushed_at,
                "cardContent": card_content,
            }
        )

    return recommendations


def process_activity_data(
    df_activity: pd.DataFrame,
    df_mapping: pd.DataFrame,
    slide_texts: dict[int, object],
    pushed_at: str,
) -> list[dict[str, object]]:
    recommendations: list[dict[str, object]] = []

    activity_columns = [clean_text(col) if clean_text(col) else f"unnamed_{idx}" for idx, col in enumerate(df_activity.columns)]
    df_activity = df_activity.copy()
    df_activity.columns = activity_columns

    mapping_columns = [clean_text(col) if clean_text(col) else f"unnamed_{idx}" for idx, col in enumerate(df_mapping.columns)]
    df_mapping = df_mapping.copy()
    df_mapping.columns = mapping_columns

    status_col = find_column(activity_columns, "总结该场活动是否存在异常")
    error_cols = [
        find_column(activity_columns, "飞检具体问题发现"),
        find_column(activity_columns, "审计具体问题发现"),
        find_column(activity_columns, "付款前审核具体问题发现"),
    ]
    if any("付款后审核具体问题发现" in col for col in activity_columns):
        error_cols.append(find_column(activity_columns, "付款后审核具体问题发现"))

    kp_col = find_column(mapping_columns, "合规知识点")
    theme_col = find_column(mapping_columns, "培训主题")
    content_col = find_column(mapping_columns, "培训内容")
    page_col = find_column(mapping_columns, "页码")
    issue_col = find_column(mapping_columns, "已发现的不合规行为")

    anomalies = df_activity[df_activity[status_col] == "存在异常"].copy()

    for _, row in anomalies.iterrows():
        employee_id = clean_cell(row["Mudid"])
        activity_id = clean_cell(row["活动单号"])
        activity_type = clean_cell(row["活动类型"])
        for col in error_cols:
            error_val = clean_cell(row[col])
            if not error_val:
                continue

            matched_rows = find_issue_rows(df_mapping, error_val)
            if matched_rows.empty:
                continue

            best_row = matched_rows.iloc[0]
            knowledge_point = clean_cell(best_row[kp_col])
            training_theme = clean_cell(best_row[theme_col])
            training_content = clean_cell(best_row[content_col])
            page_spec = parse_page_spec(best_row[page_col])
            query_keywords = [error_val, knowledge_point, training_theme, training_content]
            best_card = build_card_content(
                slide_texts=slide_texts,
                page_spec=page_spec,
                title=f"活动合规：{knowledge_point or training_theme or '异常事项'}",
                keywords=[keyword for keyword in query_keywords if keyword],
                max_lines=3,
            )
            fallback_content = training_content or f"针对活动中的异常行为：{error_val}，请加强相关合规知识学习。"
            if not clean_cell(best_card.get("content", "")):
                best_card["content"] = fallback_content
                best_card["sourceText"] = fallback_content

            recommendations.append(
                {
                "id": str(uuid.uuid4()),
                "employeeId": employee_id,
                "scenario": "举办活动",
                "activityId": activity_id,
                "activityType": activity_type,
                "activityIssue": error_val,
                "activityIssueSource": col,
                "trainingContent": training_content,
                "mappingIssue": clean_cell(best_row[issue_col]),
                "errorDescription": f"活动异常发现：{error_val}",
                "knowledgePoint": knowledge_point,
                "trainingTheme": training_theme,
                    "pushedAt": pushed_at,
                    "cardContent": best_card,
                }
            )

    return recommendations


def process_data() -> None:
    project_root = Path(__file__).resolve().parent

    exam_path = project_root / "合规考试结果与员工合规知识薄弱点分析.xlsx"
    activity_path = project_root / "模拟数据-活动-最新.xlsx"
    source_path = find_workspace_file("推荐知识来源.xlsx")
    ppt_path = find_workspace_file("Demo所需合规知识点_0624.pptx")
    output_path = project_root / "src" / "data" / "mockData.json"
    curated_path = project_root / "src" / "data" / "curatedKnowledgeCards.json"

    if not exam_path.exists():
        raise FileNotFoundError(f"Missing exam workbook: {exam_path}")
    if not activity_path.exists():
        raise FileNotFoundError(f"Missing activity workbook: {activity_path}")

    slide_texts = load_slide_texts(ppt_path)

    df_source = pd.read_excel(source_path)
    exam_lookup = build_exam_lookup(df_source)

    df_exam = pd.read_excel(exam_path, sheet_name="答题详情")
    df_activity = pd.read_excel(activity_path, sheet_name="初步demo数据")
    df_mapping = pd.read_excel(activity_path, sheet_name="培训内容与异常事项的关联")

    pushed_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    exam_recommendations = process_exam_data(df_exam, slide_texts, exam_lookup, pushed_at)
    activity_recommendations = process_activity_data(df_activity, df_mapping, slide_texts, pushed_at)

    recommendations = exam_recommendations + activity_recommendations
    curated_cards = load_curated_cards(curated_path)
    curated_count = sum(
        1
        for recommendation in recommendations
        if apply_curated_card_content(recommendation, curated_cards)
    )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8") as handle:
        json.dump(recommendations, handle, ensure_ascii=False, indent=2)

    print(f"Loaded PPT slides: {len(slide_texts)}")
    print(f"Exam recommendations: {len(exam_recommendations)}")
    print(f"Activity recommendations: {len(activity_recommendations)}")
    print(f"Curated card matches: {curated_count}/{len(recommendations)}")
    print(f"Successfully processed total {len(recommendations)} recommendations.")


if __name__ == "__main__":
    process_data()
