from __future__ import annotations

import json
from pathlib import Path

import pandas as pd


def verify() -> None:
    project_root = Path(__file__).resolve().parent
    json_path = project_root / "src" / "data" / "mockData.json"
    exam_path = project_root / "合规考试结果与员工合规知识薄弱点分析.xlsx"
    activity_path = project_root / "模拟数据-活动-最新.xlsx"

    with json_path.open("r", encoding="utf-8") as handle:
        mock_data = json.load(handle)

    df_exam = pd.read_excel(exam_path, sheet_name="答题详情")
    df_activity = pd.read_excel(activity_path, sheet_name="初步demo数据")

    exam_count = sum(1 for item in mock_data if item.get("scenario") == "合规考试")
    activity_count = sum(1 for item in mock_data if item.get("scenario") == "举办活动")

    failed_exam = df_exam[pd.to_numeric(df_exam["得分"], errors="coerce").fillna(0) == 0]
    anomalies = df_activity[df_activity["总结该场活动是否存在异常"] == "存在异常"]

    print(f"Total JSON records: {len(mock_data)}")
    print(f"Exam records in JSON: {exam_count} / Failed exams in Excel: {len(failed_exam)}")
    print(f"Activity records in JSON: {activity_count} / Anomalies in Excel: {len(anomalies)}")

    sample_exam = next((item for item in mock_data if item.get("scenario") == "合规考试"), None)
    if sample_exam:
        print("\nSample Exam Card")
        print(f"Employee: {sample_exam['employeeId']}")
        print(f"Knowledge Point: {sample_exam['knowledgePoint']}")
        print(f"Source Page: {sample_exam['cardContent'].get('sourcePage')}")
        print(sample_exam['cardContent'].get("content", ""))

    sample_activity = next((item for item in mock_data if item.get("scenario") == "举办活动"), None)
    if sample_activity:
        print("\nSample Activity Card")
        print(f"Employee: {sample_activity['employeeId']}")
        print(f"Knowledge Point: {sample_activity['knowledgePoint']}")
        print(f"Source Page: {sample_activity['cardContent'].get('sourcePage')}")
        print(sample_activity['cardContent'].get("content", ""))


if __name__ == "__main__":
    verify()
