"""Build aligned Marco Rossi animation frames and a Phaser texture atlas.

The source animation strips are losslessly extracted from the original Marco
sprite collection. Every exported frame uses the same 96x64 canvas and the
same ground pivot, so changing animation frames does not move the actor.
"""

from __future__ import annotations

import json
import math
import re
from dataclasses import dataclass
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SOURCE_DIR = ROOT / "sprites" / "player1"
SOURCE_SHEET_PATH = ROOT / "sprites" / "Player1.png"
OUTPUT_DIR = SOURCE_DIR / "marco"
FRAMES_DIR = OUTPUT_DIR / "frames"
ATLAS_IMAGE_PATH = OUTPUT_DIR / "marco-atlas.png"
ATLAS_DATA_PATH = OUTPUT_DIR / "marco-atlas.json"

FRAME_WIDTH = 96
FRAME_HEIGHT = 64
ATLAS_COLUMNS = 10
ATLAS_PADDING = 2

IDLE_LEGS_RECT = (149, 276, 170, 292)
IDLE_LEGS_PALETTE = {
    (16, 16, 8): (7, 7, 1),
    (56, 48, 16): (56, 44, 4),
    (112, 104, 56): (116, 104, 49),
    (184, 176, 112): (189, 177, 109),
    (248, 248, 232): (248, 248, 232),
}


@dataclass(frozen=True)
class FrameRect:
    x: int
    y: int
    width: int
    height: int


@dataclass(frozen=True)
class AnimationSource:
    image: str
    rects: tuple[FrameRect, ...] = ()
    frame_map: str | None = None


def rect(x: int, y: int, width: int, height: int) -> FrameRect:
    return FrameRect(x, y, width, height)


ANIMATIONS = {
    "idle": AnimationSource(
        "full_body.png",
        (
            rect(0, 0, 34, 37),
            rect(34, 0, 34, 37),
            rect(68, 0, 35, 37),
            rect(103, 0, 32, 37),
        ),
    ),
    "idle_drink": AnimationSource(
        "body1.png",
        (
            rect(0, 0, 29, 33),
            rect(34, 0, 29, 33),
            rect(68, 0, 27, 33),
            rect(100, 0, 26, 33),
            rect(131, 0, 28, 33),
            rect(164, 0, 30, 33),
            rect(199, 0, 29, 33),
            rect(233, 0, 29, 33),
            rect(267, 0, 29, 33),
            rect(301, 0, 29, 33),
            rect(335, 0, 29, 33),
            rect(369, 0, 29, 33),
            rect(403, 0, 29, 33),
            rect(437, 0, 30, 33),
            rect(472, 0, 28, 33),
            rect(505, 0, 27, 33),
            rect(537, 0, 27, 33),
            rect(569, 0, 29, 33),
        ),
    ),
    "walk": AnimationSource(
        "walk.png",
        (
            rect(0, 0, 33, 40),
            rect(33, 0, 38, 40),
            rect(71, 0, 34, 40),
            rect(105, 0, 32, 40),
        ),
    ),
    "run": AnimationSource(
        "run.png",
        tuple(rect(index * 40, 0, 40 if index < 11 else 41, 41) for index in range(12)),
    ),
    "jump": AnimationSource(
        "jump.png",
        (
            rect(0, 0, 34, 48),
            rect(34, 0, 34, 48),
            rect(68, 0, 35, 48),
            rect(103, 0, 34, 48),
            rect(137, 0, 34, 48),
            rect(171, 0, 29, 48),
        ),
    ),
    "crouch": AnimationSource(
        "down.png",
        (
            rect(0, 0, 39, 28),
            rect(39, 0, 38, 28),
            rect(77, 0, 32, 28),
        ),
    ),
    "shoot": AnimationSource("shoot_idle.png", frame_map="shoot_idle.json"),
    "walk_shoot": AnimationSource(
        "walk_shoot.png",
        (
            rect(0, 0, 50, 41),
            rect(55, 0, 51, 41),
            rect(111, 0, 37, 41),
            rect(168, 0, 37, 41),
            rect(210, 0, 37, 41),
            rect(252, 0, 37, 41),
            rect(294, 0, 37, 41),
            rect(335, 0, 35, 41),
            rect(374, 0, 34, 41),
            rect(413, 0, 32, 41),
        ),
    ),
    "run_shoot": AnimationSource("run_shoot.png", frame_map="run_shoot.json"),
    "crouch_shoot": AnimationSource("down_shoot.png", frame_map="shoot_down.json"),
    "reload": AnimationSource("walk_reload.png", frame_map="walk_reload.json"),
    "death_1": AnimationSource("death_1.png", frame_map="player1_death_1.json"),
    "death_2": AnimationSource("death_2.png", frame_map="player1_death_2.json"),
}


def numeric_suffix(value: str) -> int:
    match = re.search(r"(\d+)$", value)
    if not match:
        raise ValueError(f"Frame name has no numeric suffix: {value!r}")
    return int(match.group(1))


def load_frame_map(filename: str) -> tuple[FrameRect, ...]:
    path = ROOT / "src" / "data" / filename
    with path.open(encoding="utf-8") as source:
        definitions = json.load(source)
    definitions.sort(key=lambda definition: numeric_suffix(definition["name"]))
    return tuple(
        rect(
            definition["x"],
            definition["y"],
            definition["width"],
            definition["height"],
        )
        for definition in definitions
    )


def remove_corrupt_black(pixels: Image.Image) -> None:
    """Make only the accidental near-black opaque blocks transparent.

    The valid Marco strips contain no pixels in this RGB range. Two legacy
    strips contain solid black extraction artifacts, which are safe to remove.
    """

    data = pixels.load()
    for y in range(pixels.height):
        for x in range(pixels.width):
            red, green, blue, alpha = data[x, y]
            if alpha and red < 5 and green < 5 and blue < 5:
                data[x, y] = (0, 0, 0, 0)


def find_ground_anchor_x(frame: Image.Image) -> float:
    alpha = frame.getchannel("A")
    bounds = alpha.getbbox()
    if bounds is None:
        raise ValueError("Cannot align an empty Marco frame")

    left, top, right, bottom = bounds
    lower_band_top = top + math.floor((bottom - top) * 0.58)
    occupied_x = [
        x
        for y in range(lower_band_top, bottom)
        for x in range(left, right)
        if frame.getpixel((x, y))[3]
    ]
    if not occupied_x:
        occupied_x = [
            x
            for y in range(top, bottom)
            for x in range(left, right)
            if frame.getpixel((x, y))[3]
        ]
    return (min(occupied_x) + max(occupied_x) + 1) / 2


def normalize_frame(source: Image.Image, frame_rect: FrameRect) -> Image.Image:
    frame = source.crop(
        (
            frame_rect.x,
            frame_rect.y,
            frame_rect.x + frame_rect.width,
            frame_rect.y + frame_rect.height,
        )
    )
    remove_corrupt_black(frame)

    anchor_x = find_ground_anchor_x(frame)
    destination_x = round(FRAME_WIDTH / 2 - anchor_x)
    destination_y = FRAME_HEIGHT - source.height + frame_rect.y

    if destination_x < 0 or destination_x + frame.width > FRAME_WIDTH:
        raise ValueError(
            f"Frame does not fit horizontally: source={frame_rect}, x={destination_x}"
        )
    if destination_y < 0 or destination_y + frame.height > FRAME_HEIGHT:
        raise ValueError(
            f"Frame does not fit vertically: source={frame_rect}, y={destination_y}"
        )

    normalized = Image.new("RGBA", (FRAME_WIDTH, FRAME_HEIGHT), (0, 0, 0, 0))
    normalized.alpha_composite(frame, (destination_x, destination_y))
    return normalized


def build_idle_legs_layer() -> Image.Image:
    """Extract and recolor the original lower-body layer used by body1."""

    source_sheet = Image.open(SOURCE_SHEET_PATH).convert("RGBA")
    legs = source_sheet.crop(IDLE_LEGS_RECT)
    pixels = legs.load()
    for y in range(legs.height):
        for x in range(legs.width):
            red, green, blue, alpha = pixels[x, y]
            if not alpha:
                continue
            mapped = IDLE_LEGS_PALETTE.get((red, green, blue))
            if mapped is None:
                raise ValueError(f"Unexpected color in Marco idle legs: {(red, green, blue)}")
            pixels[x, y] = (*mapped, alpha)
    return normalize_frame(legs, rect(0, 0, legs.width, legs.height))


def extract_frames() -> list[tuple[str, Image.Image]]:
    extracted = []
    idle_legs = build_idle_legs_layer()
    for animation_name, definition in ANIMATIONS.items():
        source_path = SOURCE_DIR / definition.image
        source = Image.open(source_path).convert("RGBA")
        rects = definition.rects or load_frame_map(definition.frame_map or "")
        animation_directory = FRAMES_DIR / animation_name
        animation_directory.mkdir(parents=True, exist_ok=True)

        for index, frame_rect in enumerate(rects):
            name = f"{animation_name}_{index:02d}"
            frame = normalize_frame(source, frame_rect)
            if animation_name == "idle_drink":
                upper_body = frame
                frame = idle_legs.copy()
                frame.alpha_composite(upper_body)
            frame.save(animation_directory / f"{name}.png", optimize=True)
            extracted.append((name, frame))
    return extracted


def build_atlas(frames: list[tuple[str, Image.Image]]) -> None:
    rows = math.ceil(len(frames) / ATLAS_COLUMNS)
    atlas_width = ATLAS_PADDING + ATLAS_COLUMNS * (FRAME_WIDTH + ATLAS_PADDING)
    atlas_height = ATLAS_PADDING + rows * (FRAME_HEIGHT + ATLAS_PADDING)
    atlas = Image.new("RGBA", (atlas_width, atlas_height), (0, 0, 0, 0))
    atlas_frames = {}

    for index, (name, frame) in enumerate(frames):
        column = index % ATLAS_COLUMNS
        row = index // ATLAS_COLUMNS
        x = ATLAS_PADDING + column * (FRAME_WIDTH + ATLAS_PADDING)
        y = ATLAS_PADDING + row * (FRAME_HEIGHT + ATLAS_PADDING)
        atlas.alpha_composite(frame, (x, y))
        atlas_frames[name] = {
            "frame": {"x": x, "y": y, "w": FRAME_WIDTH, "h": FRAME_HEIGHT},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {
                "x": 0,
                "y": 0,
                "w": FRAME_WIDTH,
                "h": FRAME_HEIGHT,
            },
            "sourceSize": {"w": FRAME_WIDTH, "h": FRAME_HEIGHT},
            "pivot": {"x": 0.5, "y": 1},
        }

    atlas.save(ATLAS_IMAGE_PATH, optimize=True)
    atlas_data = {
        "frames": atlas_frames,
        "meta": {
            "app": "scripts/build_marco_atlas.py",
            "version": "1.0",
            "image": ATLAS_IMAGE_PATH.name,
            "format": "RGBA8888",
            "size": {"w": atlas_width, "h": atlas_height},
            "scale": "1",
        },
    }
    with ATLAS_DATA_PATH.open("w", encoding="utf-8", newline="\n") as target:
        json.dump(atlas_data, target, ensure_ascii=False, indent=2)
        target.write("\n")


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    frames = extract_frames()
    build_atlas(frames)
    print(f"Built {len(frames)} Marco frames")
    print(f"Atlas image: {ATLAS_IMAGE_PATH.relative_to(ROOT)}")
    print(f"Atlas data:  {ATLAS_DATA_PATH.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
