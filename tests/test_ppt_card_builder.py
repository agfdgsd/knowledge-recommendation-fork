from ppt_card_builder import (
    apply_curated_card_content,
    build_card_content,
    find_workspace_file,
    load_curated_cards,
    load_slide_texts,
    parse_page_spec,
    select_relevant_lines,
)


def test_parse_page_spec_handles_single_pages_and_ranges():
    assert parse_page_spec(4).pages == (4,)
    assert parse_page_spec("5-6").pages == (5, 6)
    assert parse_page_spec("12-13").pages == (12, 13)
    assert parse_page_spec("24-28").pages == (24, 25, 26, 27, 28)


def test_load_slide_texts_reads_expected_ppt_lines():
    ppt_path = find_workspace_file("Demo所需合规知识点_0624.pptx")
    slides = load_slide_texts(ppt_path)

    assert 4 in slides
    assert 7 in slides
    assert any("外部招待的目的与原则" in line for line in slides[4].lines)
    assert any("患者接触常见雷区" in line for line in slides[7].lines)


def test_select_relevant_lines_picks_the_matching_sentence():
    ppt_path = find_workspace_file("Demo所需合规知识点_0624.pptx")
    slides = load_slide_texts(ppt_path)

    patient_contact_lines = select_relevant_lines(slides[7].lines, ["患者信息收集"])
    direct_contact_lines = select_relevant_lines(slides[7].lines, ["不当患者接触的行为"])

    assert any("私自收集或处理患者个人信息" in line for line in patient_contact_lines)
    assert any("直接接触患者" in line for line in direct_contact_lines)


def test_build_card_content_uses_best_matching_page_text():
    ppt_path = find_workspace_file("Demo所需合规知识点_0624.pptx")
    slides = load_slide_texts(ppt_path)

    card = build_card_content(
        slides,
        parse_page_spec("5-6"),
        "合规要点：员工个人利益冲突",
        ["员工个人利益冲突"],
    )

    assert card["title"] == "合规要点：员工个人利益冲突"
    assert card["sourcePages"] == [6]
    assert "利益冲突" in card["content"]
    assert card["images"] == ["/ppt-placeholder.svg"]


def test_apply_curated_card_content_uses_question_level_match():
    curated_cards = load_curated_cards(find_workspace_file("src/data/curatedKnowledgeCards.json"))
    recommendation = {
        "scenario": "合规考试",
        "questionId": "6",
        "questionText": "下列选项中，请选择一线业务/Field Force在赞助会议中允许开展的事项：",
        "knowledgePoint": "一线业务在赞助会中的执行边界。",
        "trainingTheme": "赞助会",
        "cardContent": {
            "title": "合规要点：一线业务在赞助会中的执行边界。",
            "content": "HCO Sponsorship (including 专题会) Meeting Dos & Don’ts",
            "images": [],
            "sourcePage": "2",
        },
    }

    assert apply_curated_card_content(recommendation, curated_cards) is True

    card = recommendation["cardContent"]
    assert card["curationStatus"] == "curated"
    assert card["sourceContext"] == "第2页 / HCO Sponsorship Meeting Dos & Don’ts / Dos & Expectation / 会议执行行"
    assert "PPT原文摘录" in card["content"]
    assert "只参与GSK卫星会现场的执行支持和拍照。" in card["content"]
    assert "销售可以参加专题会学习疾病/产品相关内容。" in card["content"]
    assert "可以分享已确认GSK赞助的活动的信息。" not in card["content"]
    assert card["images"] == ["/ppt-snippets/exam-sponsorship-field-force-allowed-actions.png"]
