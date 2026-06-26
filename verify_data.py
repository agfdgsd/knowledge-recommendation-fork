import pandas as pd
import json

def verify():
    exam_path = '/Users/ammaralikhan/Documents/trae_projects/sales knowledge recommendation/合规考试结果与员工合规知识薄弱点分析.xlsx'
    activity_path = '/Users/ammaralikhan/Documents/trae_projects/sales knowledge recommendation/模拟数据-活动-最新.xlsx'
    json_path = '/Users/ammaralikhan/Documents/trae_projects/sales knowledge recommendation/src/data/mockData.json'

    with open(json_path, 'r', encoding='utf-8') as f:
        mock_data = json.load(f)

    print(f"Total JSON records: {len(mock_data)}")

    # Check Exam Data consistency
    df_exam = pd.read_excel(exam_path, sheet_name='答题详情')
    failed_exam = df_exam[df_exam['得分'] == 0]
    print(f"Excel Failed Exams: {len(failed_exam)}")
    
    # Check Activity Data consistency
    df_activity = pd.read_excel(activity_path, sheet_name='初步demo数据')
    anomalies = df_activity[df_activity['总结该场活动是否存在异常'] == '存在异常']
    print(f"Excel Activity Anomalies: {len(anomalies)}")

    # Verify a few mappings
    print("\nSample Verification (Exam):")
    if len(mock_data) > 0:
        sample = next((x for x in mock_data if x['scenario'] == '合规考试'), None)
        if sample:
            print(f"JSON: ID={sample['employeeId']}, Theme={sample['trainingTheme']}, KP={sample['knowledgePoint']}")
            match = df_exam[(df_exam['员工ID'] == sample['employeeId']) & (df_exam['考点'] == sample['knowledgePoint'])]
            print(f"Excel Match Found: {not match.empty}")

    print("\nSample Verification (Activity):")
    sample_act = next((x for x in mock_data if x['scenario'] == '举办活动'), None)
    if sample_act:
        print(f"JSON: ID={sample_act['employeeId']}, Theme={sample_act['trainingTheme']}, KP={sample_act['knowledgePoint']}")
        match_act = df_activity[df_activity['Mudid'] == sample_act['employeeId']]
        print(f"Excel Match Found (by ID): {not match_act.empty}")

    # Check unique User IDs
    user_ids = sorted(list(set(x['employeeId'] for x in mock_data)))
    print(f"\nUnique User IDs: {user_ids}")
    
    # Check Scenarios
    scenarios = sorted(list(set(x['scenario'] for x in mock_data)))
    print(f"Scenarios found: {scenarios}")

if __name__ == "__main__":
    verify()
