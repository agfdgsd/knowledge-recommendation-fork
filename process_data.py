import pandas as pd
import json
import uuid
from datetime import datetime
import numpy as np

def clean_val(val):
    if pd.isna(val) or str(val).lower() in ['nan', '无', 'n/a', '', '-']:
        return ""
    return str(val).strip()

def find_matching_issue(error_val, df_mapping):
    """尝试找到匹配的问题，处理前缀和细微差异"""
    # 先尝试精确匹配
    match = df_mapping[df_mapping['已发现的不合规行为/无法发现的不合规行为'] == error_val]
    if not match.empty:
        return match
    
    # 去掉 Operation gapXX: 前缀后再匹配
    if "Operation gap" in error_val:
        # 提取冒号后面的内容
        if ":" in error_val:
            cleaned_error = error_val.split(":", 1)[1].strip()
            match = df_mapping[df_mapping['已发现的不合规行为/无法发现的不合规行为'] == cleaned_error]
            if not match.empty:
                return match
    
    # 处理 "照片显示..." 这类前缀
    if "照片显示" in error_val:
        cleaned_error = error_val.replace("照片显示", "").strip()
        match = df_mapping[df_mapping['已发现的不合规行为/无法发现的不合规行为'] == cleaned_error]
        if not match.empty:
            return match
    
    return pd.DataFrame()

def process_data():
    exam_path = '/Users/ammaralikhan/Documents/trae_projects/sales knowledge recommendation/合规考试结果与员工合规知识薄弱点分析.xlsx'
    activity_path = '/Users/ammaralikhan/Documents/trae_projects/sales knowledge recommendation/模拟数据-活动-最新.xlsx'
    
    recommendations = []
    
    # 1. Process Exam Data
    try:
        print("Processing Exam Data...")
        df_exam = pd.read_excel(exam_path, sheet_name='答题详情')
        # Filter for score 0
        df_failed = df_exam[df_exam['得分'] == 0].copy()
        
        for _, row in df_failed.iterrows():
            error_desc = f"在合规考试中，题目：'{row['问题内容']}' 回答错误。您的答案是 '{row['用户答案']}'，正确答案应该是 '{row['正确选项']}'。"
            
            recommendations.append({
                "id": str(uuid.uuid4()),
                "employeeId": str(row['员工ID']),
                "scenario": "合规考试",
                "errorDescription": error_desc,
                "knowledgePoint": clean_val(row['考点']),
                "trainingTheme": clean_val(row['薄弱主题']),
                "pushedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                "cardContent": {
                    "title": f"合规要点：{clean_val(row['考点'])}",
                    "content": clean_val(row['选项解析']),
                    "images": ["https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=medical%20compliance%20training%20card&image_size=landscape_16_9"]
                }
            })
        print(f"Added {len(df_failed)} exam records.")
    except Exception as e:
        print(f"Error processing exam data: {e}")

    # 2. Process Activity Data
    try:
        print("Processing Activity Data...")
        df_activity = pd.read_excel(activity_path, sheet_name='初步demo数据')
        # Mapping sheet: Try to read it
        df_mapping = pd.read_excel(activity_path, sheet_name='培训内容与异常事项的关联')
        
        # Check if first row is actually contains the headers or actual data (check if '已发现的不合规行为/无法发现的不合规行为' column exists
        if '已发现的不合规行为/无法发现的不合规行为' not in df_mapping.columns:
            # Old format - first row is header
            headers = df_mapping.iloc[0].tolist()
            df_mapping = df_mapping[1:].copy()
            df_mapping.columns = headers
        
        # Clean mapping data
        df_mapping['已发现的不合规行为/无法发现的不合规行为'] = df_mapping['已发现的不合规行为/无法发现的不合规行为'].astype(str).str.strip()
        
        # Filter for anomalies
        df_anomalies = df_activity[df_activity['总结该场活动是否存在异常'] == '存在异常'].copy()
        
        activity_count = 0
        skipped_count = 0
        for _, row in df_anomalies.iterrows():
            # Collect error descriptions from multiple columns
            error_cols = ['飞检具体问题发现', '审计具体问题发现', '付款前审核具体问题发现']
            for col in error_cols:
                error_val = clean_val(row[col])
                if error_val:
                    # Find mapping for this specific error
                    match = find_matching_issue(error_val, df_mapping)
                    
                    if not match.empty:
                        kp = clean_val(match.iloc[0]['合规知识点']) or "合规行为规范"
                        theme = clean_val(match.iloc[0]['培训主题']) or "日常合规要求"
                        # Try to get training content if available
                        train_content = clean_val(match.iloc[0]['培训内容'])
                        content = train_content if train_content else f"针对活动中的异常行为：{error_val}，请加强相关合规知识学习。"
                        
                        recommendations.append({
                            "id": str(uuid.uuid4()),
                            "employeeId": str(row['Mudid']),
                            "scenario": "举办活动",
                            "errorDescription": f"活动异常发现：{error_val}",
                            "knowledgePoint": kp,
                            "trainingTheme": theme,
                            "pushedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                            "cardContent": {
                                "title": f"活动合规：{kp}",
                                "content": content,
                                "images": ["https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=pharmaceutical%20sales%20activity%20compliance&image_size=landscape_16_9"]
                            }
                        })
                        activity_count += 1
                    else:
                        skipped_count += 1
                        print(f"  - 跳过无映射的问题: {error_val}")
        print(f"Added {activity_count} activity records.")
        print(f"Skipped {skipped_count} records without mapping.")
    except Exception as e:
        print(f"Error processing activity data: {e}")

    # Save to JSON
    output_path = '/Users/ammaralikhan/Documents/trae_projects/sales knowledge recommendation/src/data/mockData.json'
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(recommendations, f, ensure_ascii=False, indent=2)
    print(f"Successfully processed total {len(recommendations)} recommendations.")

if __name__ == "__main__":
    process_data()
