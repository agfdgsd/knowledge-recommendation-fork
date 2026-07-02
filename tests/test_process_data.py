import pandas as pd

from process_data import find_issue_rows


def test_find_issue_rows_does_not_fuzzy_match_unrelated_payment_issue():
    mapping = pd.DataFrame(
        [
            {
                "已发现的不合规行为/无法发现的不合规行为": "付费讲者与计划讲者不一致，且未申请变更讲者",
                "合规知识点": "赞助会计划讲者变更",
            }
        ]
    )

    matched = find_issue_rows(mapping, "未执行付费")

    assert matched.empty


def test_find_issue_rows_matches_manual_activity_issue_alias():
    mapping = pd.DataFrame(
        [
            {
                "已发现的不合规行为/无法发现的不合规行为": "同时段存在多笔餐费报销，存在未实际发生用餐的会议",
                "合规知识点": "用餐真实性",
            }
        ]
    )

    matched = find_issue_rows(mapping, "同时段存在多笔餐费报销，其中ABC0049未实际发生用餐")

    assert len(matched) == 1
