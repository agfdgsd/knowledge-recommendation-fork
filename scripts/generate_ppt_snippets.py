from __future__ import annotations

from pathlib import Path

from PIL import Image


SLIDE_W = 12_192_000
SLIDE_H = 6_858_000


Crop = tuple[int, tuple[int, int, int, int]]


def emu_box(x: int, y: int, w: int, h: int) -> tuple[int, int, int, int]:
    return (x, y, x + w, y + h)


def crop_slide(slides_dir: Path, crop: Crop, padding: int = 80_000) -> Image.Image:
    slide, (x1, y1, x2, y2) = crop
    image = Image.open(slides_dir / f"slide-{slide:02d}.png").convert("RGB")
    left = max(0, round((x1 - padding) / SLIDE_W * image.width))
    top = max(0, round((y1 - padding) / SLIDE_H * image.height))
    right = min(image.width, round((x2 + padding) / SLIDE_W * image.width))
    bottom = min(image.height, round((y2 + padding) / SLIDE_H * image.height))
    return image.crop((left, top, right, bottom))


def compose(crops: list[Image.Image]) -> Image.Image:
    if len(crops) == 1:
        return crops[0]

    gap = 36
    width = max(crop.width for crop in crops)
    height = sum(crop.height for crop in crops) + gap * (len(crops) - 1)
    canvas = Image.new("RGB", (width, height), "white")
    y = 0
    for crop in crops:
        x = (width - crop.width) // 2
        canvas.paste(crop, (x, y))
        y += crop.height + gap
    return canvas


SNIPPETS: dict[str, list[Crop]] = {
    "exam-sponsorship-field-force-allowed-actions": [
        (2, emu_box(0, 5_049_670, 6_402_805, 900_650)),
    ],
    "sponsorship-hco-logistics-no-support": [
        (2, emu_box(5_029_200, 5_049_670, 1_373_605, 900_650)),
        (2, emu_box(6_402_805, 4_460_728, 5_776_496, 878_564)),
    ],
    "sponsorship-speaker-change": [
        (2, emu_box(0, 4_130_191, 6_402_805, 1_820_129)),
        (2, emu_box(6_402_805, 3_887_282, 5_776_496, 1_452_010)),
    ],
    "sponsorship-business-document-boundary": [
        (2, emu_box(5_029_200, 3_048_192, 1_373_605, 1_081_999)),
        (2, emu_box(6_402_805, 3_887_282, 5_776_496, 573_446)),
    ],
    "sponsorship-attendee-expense-reimbursement": [
        (2, emu_box(6_402_805, 5_339_292, 5_776_496, 752_262)),
    ],
    "sponsorship-non-hcp-or-family-value-transfer": [
        (2, emu_box(0, 5_049_670, 6_402_805, 900_650)),
        (2, emu_box(6_402_805, 5_339_292, 5_776_496, 752_262)),
    ],
    "sponsorship-expense-records": [
        (2, emu_box(0, 5_950_320, 6_402_805, 828_449)),
        (2, emu_box(6_402_805, 5_339_292, 5_776_496, 752_262)),
    ],
    "standalone-purpose-principles": [
        (1, emu_box(0, 1_142_186, 7_118_595, 3_511_906)),
    ],
    "standalone-location-reasonableness": [
        (1, emu_box(0, 2_131_241, 11_936_892, 1_338_134)),
    ],
    "standalone-attendee-family-meal": [
        (1, emu_box(0, 3_469_375, 11_936_892, 1_184_717)),
    ],
    "standalone-change-support-duration": [
        (1, emu_box(0, 2_131_241, 11_936_892, 1_338_134)),
        (1, emu_box(0, 4_654_092, 11_936_892, 989_055)),
        (1, emu_box(0, 5_643_147, 11_936_892, 465_438)),
    ],
    "standalone-expense-authenticity": [
        (1, emu_box(0, 2_131_241, 11_936_892, 1_338_134)),
        (1, emu_box(0, 4_654_092, 11_936_892, 989_055)),
        (1, emu_box(0, 5_643_147, 11_936_892, 465_438)),
    ],
    "zero-tolerance-truthfulness": [
        (15, emu_box(365_126, 303_359, 11_200_000, 5_900_000)),
    ],
    "self-run-meal-risk": [
        (16, emu_box(365_124, 1_101_724, 11_331_575, 2_300_000)),
        (17, emu_box(1_054_607, 1_034_939, 9_900_000, 3_500_000)),
    ],
    "patient-information-collection": [
        (7, emu_box(1_083_813, 1_894_115, 9_750_964, 2_688_772)),
    ],
    "patient-direct-contact": [
        (7, emu_box(1_083_813, 1_894_115, 9_750_964, 2_688_772)),
    ],
    "patient-education-direct-contact": [
        (8, emu_box(1_308_100, 1_565_501, 9_324_975, 3_659_290)),
    ],
    "conflict-of-interest-disclosure": [
        (6, emu_box(668_945, 1_410_118, 10_811_697, 3_714_332)),
    ],
    "medical-business-collaboration-boundary": [
        (19, emu_box(2_800_000, 900_000, 9_000_000, 5_450_000)),
    ],
    "off-label-standard-response": [
        (21, emu_box(2_961_334, 2_353_708, 8_700_000, 2_800_000)),
        (22, emu_box(6_121_804, 1_576_517, 4_995_333, 4_586_533)),
    ],
    "daily-visit-snacks-private-service": [
        (11, emu_box(6_121_804, 1_576_517, 4_995_333, 4_586_533)),
    ],
    "gift-policy-external-parties": [
        (14, emu_box(365_124, 1_420_411, 11_460_164, 4_950_000)),
    ],
    "ht-organization-location-real-name": [
        (9, emu_box(3_391_077, 1_612_934, 6_200_000, 2_100_000)),
        (10, emu_box(1_083_813, 1_894_115, 9_750_964, 2_688_772)),
    ],
    "ht-photo-and-speaker-rules": [
        (9, emu_box(3_447_733, 1_801_566, 7_254_828, 3_489_724)),
    ],
    "ht-meal-ordering": [
        (9, emu_box(3_447_733, 1_801_566, 7_254_828, 3_489_724)),
    ],
    "external-hospitality-purpose-invoice": [
        (4, emu_box(1_337_094, 2_096_219, 9_391_866, 2_191_109)),
    ],
    "gmeal-location-and-entertainment-risk": [
        (12, emu_box(193_548, 199_033, 11_806_000, 1_353_542)),
    ],
    "external-meal-standard-truthfulness": [
        (12, emu_box(193_548, 199_033, 11_806_000, 1_353_542)),
        (13, emu_box(242_531, 695_325, 11_700_000, 5_250_000)),
    ],
    "external-meal-approval-authority": [
        (23, emu_box(668_945, 1_410_118, 10_811_697, 4_139_578)),
    ],
    "business-reporting-prohibited-items": [
        (29, emu_box(365_125, 414_608, 11_800_000, 5_600_000)),
        (2, emu_box(6_402_805, 1_170_432, 5_776_496, 4_165_122)),
        (7, emu_box(1_083_813, 1_894_115, 9_750_964, 2_688_772)),
        (11, emu_box(6_121_804, 1_576_517, 4_995_333, 4_586_533)),
    ],
}


def main() -> None:
    root = Path(__file__).resolve().parents[1]
    slides_dir = root / ".ppt_export_tmp_4k"
    output_dir = root / "public" / "ppt-snippets"
    output_dir.mkdir(parents=True, exist_ok=True)

    missing = [path for path in (slides_dir / f"slide-{i:02d}.png" for i in range(1, 30)) if not path.exists()]
    if missing:
        raise FileNotFoundError(f"Missing exported slide images: {missing[:3]}")

    for snippet_id, crop_defs in SNIPPETS.items():
        crops = [crop_slide(slides_dir, crop_def) for crop_def in crop_defs]
        image = compose(crops)
        image.save(output_dir / f"{snippet_id}.png", optimize=True)

    print(f"Generated {len(SNIPPETS)} PPT snippets in {output_dir}")


if __name__ == "__main__":
    main()
