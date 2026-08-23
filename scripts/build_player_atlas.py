"""Build normalized player frames, a Phaser atlas, and a contact sheet.

The JSON configuration keeps every crop deterministic and editable. Sources
may be an RGB sprite sheet with a flat chroma-key background or existing RGBA
strips. Composed animations can reuse normalized layers or add effect-only
overlays without duplicating the character body.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import shutil
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CONFIG_DIR = ROOT / "scripts" / "sprite_configs"


def parse_arguments() -> argparse.Namespace:
    """Parse the config path supplied by the caller."""

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", required=True, help="JSON config path relative to the repository")
    return parser.parse_args()


def resolve_repo_path(value: str) -> Path:
    """Resolve a configured path and keep it inside the repository."""

    path = (ROOT / value).resolve()
    try:
        path.relative_to(ROOT)
    except ValueError as error:
        raise ValueError(f"Configured path escapes the repository: {value}") from error
    return path


def load_config(path_value: str) -> dict[str, Any]:
    """Load and minimally validate one atlas configuration."""

    path = resolve_repo_path(path_value)
    with path.open(encoding="utf-8") as source:
        config = json.load(source)

    required = ("slug", "source", "output", "background", "frameSize", "animations")
    missing = [key for key in required if key not in config]
    if missing:
        raise ValueError(f"Missing config keys: {', '.join(missing)}")
    if len(config["background"]) != 3 or len(config["frameSize"]) != 2:
        raise ValueError("background must be RGB and frameSize must contain width and height")
    return config


def chroma_key(source: Image.Image, background: tuple[int, int, int]) -> Image.Image:
    """Convert the exact configured RGB background to transparent pixels."""

    image = source.convert("RGBA")
    pixels = image.load()
    for y in range(image.height):
        for x in range(image.width):
            red, green, blue, alpha = pixels[x, y]
            if alpha and (red, green, blue) == background:
                pixels[x, y] = (0, 0, 0, 0)
    return image


def resolve_backgrounds(
    definition: dict[str, Any],
    default_background: tuple[int, int, int],
) -> tuple[tuple[int, int, int], ...]:
    """Return the primary and optional extra chroma-key colors for one state."""

    colors = [definition.get("background", default_background)]
    colors.extend(definition.get("additionalBackgrounds", []))
    backgrounds = tuple(tuple(color) for color in colors)
    if any(len(color) != 3 for color in backgrounds):
        raise ValueError("Animation background colors must be RGB triples")
    return backgrounds


def build_palette(
    config: dict[str, Any],
    background: tuple[int, int, int],
    image_cache: dict[Path, Image.Image],
) -> tuple[tuple[int, int, int], ...]:
    """Collect the optional canonical palette used to harmonize legacy strips."""

    palette_source = config.get("paletteSource")
    if not palette_source:
        return ()

    path = resolve_repo_path(palette_source)
    source = image_cache.setdefault(path, Image.open(path).convert("RGBA"))
    palette_rect = config.get("paletteRect", [0, 0, source.width, source.height])
    left, top, width, height = palette_rect
    crop = source.crop((left, top, left + width, top + height))
    colors = {
        (red, green, blue)
        for red, green, blue, alpha in crop.get_flattened_data()
        if alpha and (red, green, blue) != background
    }
    if not colors:
        raise ValueError("The configured canonical palette is empty")
    return tuple(sorted(colors))


def remap_palette(
    image: Image.Image,
    palette: tuple[tuple[int, int, int], ...],
    mapping_cache: dict[tuple[int, int, int], tuple[int, int, int]],
) -> None:
    """Map opaque colors to their nearest canonical palette entries."""

    if not palette:
        return

    pixels = image.load()
    for y in range(image.height):
        for x in range(image.width):
            red, green, blue, alpha = pixels[x, y]
            if not alpha:
                continue
            color = (red, green, blue)
            mapped = mapping_cache.get(color)
            if mapped is None:
                mapped = min(
                    palette,
                    key=lambda candidate: (
                        (red - candidate[0]) ** 2
                        + (green - candidate[1]) ** 2
                        + (blue - candidate[2]) ** 2
                    ),
                )
                mapping_cache[color] = mapped
            pixels[x, y] = (*mapped, alpha)


def find_ground_anchor_x(frame: Image.Image) -> float:
    """Find the horizontal center of the occupied lower-body band."""

    bounds = frame.getchannel("A").getbbox()
    if bounds is None:
        raise ValueError("Cannot align an empty frame")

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


def normalize_frame(frame: Image.Image, frame_size: tuple[int, int]) -> Image.Image:
    """Trim and align a frame on the shared bottom-centered canvas."""

    bounds = frame.getchannel("A").getbbox()
    if bounds is None:
        raise ValueError("Cannot normalize an empty crop")
    frame = frame.crop(bounds)

    canvas_width, canvas_height = frame_size
    if frame.width > canvas_width or frame.height > canvas_height:
        raise ValueError(
            f"Frame {frame.size} does not fit the configured canvas {frame_size}"
        )

    anchor_x = find_ground_anchor_x(frame)
    destination_x = round(canvas_width / 2 - anchor_x)
    destination_y = canvas_height - frame.height
    if destination_x < 0 or destination_x + frame.width > canvas_width:
        raise ValueError(
            f"Frame {frame.size} does not fit horizontally at x={destination_x}"
        )

    normalized = Image.new("RGBA", frame_size, (0, 0, 0, 0))
    normalized.alpha_composite(frame, (destination_x, destination_y))
    return normalized


def extract_animation(
    definition: dict[str, Any],
    default_source: Path,
    background: tuple[int, int, int],
    frame_size: tuple[int, int],
    palette: tuple[tuple[int, int, int], ...],
    mapping_cache: dict[tuple[int, int, int], tuple[int, int, int]],
    image_cache: dict[Path, Image.Image],
) -> list[Image.Image]:
    """Extract and normalize every configured crop in one animation."""

    source_path = resolve_repo_path(definition.get("source", str(default_source.relative_to(ROOT))))
    source = image_cache.setdefault(source_path, Image.open(source_path).convert("RGBA"))
    backgrounds = resolve_backgrounds(definition, background)
    frames: list[Image.Image] = []
    for index, values in enumerate(definition["rects"]):
        if len(values) != 4:
            raise ValueError(f"Invalid crop #{index}: {values}")
        x, y, width, height = values
        if x < 0 or y < 0 or width <= 0 or height <= 0:
            raise ValueError(f"Invalid crop #{index}: {values}")
        if x + width > source.width or y + height > source.height:
            raise ValueError(f"Crop #{index} exceeds {source_path.relative_to(ROOT)}")
        frame = source.crop((x, y, x + width, y + height))
        for key_color in backgrounds:
            frame = chroma_key(frame, key_color)
        remap_palette(frame, palette, mapping_cache)
        frames.append(normalize_frame(frame, frame_size))
    return frames


def compose_animation(
    definition: dict[str, Any],
    animations: dict[str, list[Image.Image]],
    frame_size: tuple[int, int],
) -> list[Image.Image]:
    """Compose an animation from reusable normalized lower and upper layers."""

    compose = definition["compose"]
    base_name = compose["base"]
    overlay_name = compose["overlay"]
    if base_name not in animations or overlay_name not in animations:
        raise ValueError(f"Compose dependencies must precede the animation: {base_name}, {overlay_name}")

    count = compose["count"]
    base_rect = tuple(compose["baseRect"])
    overlay_rect = tuple(compose["overlayRect"])
    frames = []
    for index in range(count):
        base = animations[base_name][index % len(animations[base_name])]
        overlay = animations[overlay_name][index % len(animations[overlay_name])]
        frame = Image.new("RGBA", frame_size, (0, 0, 0, 0))
        frame.alpha_composite(base.crop(base_rect), (base_rect[0], base_rect[1]))
        frame.alpha_composite(overlay.crop(overlay_rect), (overlay_rect[0], overlay_rect[1]))
        if frame.getchannel("A").getbbox() is None:
            raise ValueError(f"Composed frame #{index} is empty")
        frames.append(frame)
    return frames


def compose_body_parts_animation(
    definition: dict[str, Any],
    background: tuple[int, int, int],
    frame_size: tuple[int, int],
    palette: tuple[tuple[int, int, int], ...],
    mapping_cache: dict[tuple[int, int, int], tuple[int, int, int]],
    image_cache: dict[Path, Image.Image],
) -> list[Image.Image]:
    """Join isolated upper- and lower-body crops from a modular sprite sheet."""

    compose = definition["bodyPartsCompose"]
    torsos = compose["torsos"]
    legs = compose["legs"]
    count = compose["count"]
    if not torsos or not legs:
        raise ValueError("Body-parts sequences cannot be empty")

    leg_source_path = resolve_repo_path(compose["legSource"])
    leg_source = image_cache.setdefault(
        leg_source_path,
        Image.open(leg_source_path).convert("RGBA"),
    )
    torso_source_path = resolve_repo_path(compose.get("torsoSource", compose["legSource"]))
    torso_source = image_cache.setdefault(
        torso_source_path,
        Image.open(torso_source_path).convert("RGBA"),
    )
    part_cache: dict[tuple[Path, int, int, int, int], Image.Image] = {}

    def extract_part(
        source_path: Path,
        source: Image.Image,
        part: dict[str, Any],
        part_name: str,
    ) -> tuple[Image.Image, tuple[int, int]]:
        """Validate, crop, key, and position one configured body part."""

        x, y, width, height = part["rect"]
        if x < 0 or y < 0 or width <= 0 or height <= 0:
            raise ValueError(f"Invalid {part_name} crop: {part['rect']}")
        if x + width > source.width or y + height > source.height:
            raise ValueError(f"{part_name.title()} crop exceeds {source_path.relative_to(ROOT)}")

        cache_key = (source_path, x, y, width, height)
        frame = part_cache.get(cache_key)
        if frame is None:
            frame = chroma_key(
                source.crop((x, y, x + width, y + height)),
                background,
            )
            remap_palette(frame, palette, mapping_cache)
            part_cache[cache_key] = frame

        destination_x, destination_y = part["destination"]
        if (
            destination_x < 0
            or destination_y < 0
            or destination_x + width > frame_size[0]
            or destination_y + height > frame_size[1]
        ):
            raise ValueError(
                f"{part_name.title()} destination exceeds the canvas: {part['destination']}"
            )
        return frame, (destination_x, destination_y)

    frames = []
    for index in range(count):
        frame = Image.new("RGBA", frame_size, (0, 0, 0, 0))

        leg = legs[index % len(legs)]
        leg_frame, leg_destination = extract_part(
            leg_source_path,
            leg_source,
            leg,
            "leg",
        )
        frame.alpha_composite(leg_frame, leg_destination)

        torso = torsos[index % len(torsos)]
        torso_frame, torso_destination = extract_part(
            torso_source_path,
            torso_source,
            torso,
            "torso",
        )
        frame.alpha_composite(torso_frame, torso_destination)

        if frame.getchannel("A").getbbox() is None:
            raise ValueError(f"Body-parts frame #{index} is empty")
        frames.append(frame)
    return frames


def clear_frames_directory(frames_directory: Path, output_directory: Path) -> None:
    """Remove only the generated frames directory after validating its scope."""

    resolved_frames = frames_directory.resolve()
    resolved_output = output_directory.resolve()
    if resolved_frames.parent != resolved_output or resolved_frames.name != "frames":
        raise ValueError(f"Unsafe generated frames path: {resolved_frames}")
    if resolved_frames.exists():
        shutil.rmtree(resolved_frames)
    resolved_frames.mkdir(parents=True)


def save_frames(
    animations: dict[str, list[Image.Image]],
    frames_directory: Path,
) -> list[tuple[str, str, Image.Image]]:
    """Save per-state PNG files and return the ordered atlas entries."""

    entries = []
    for animation_name, frames in animations.items():
        animation_directory = frames_directory / animation_name
        animation_directory.mkdir()
        for index, frame in enumerate(frames):
            name = f"{animation_name}_{index:02d}"
            frame.save(animation_directory / f"{name}.png", optimize=True)
            entries.append((animation_name, name, frame))
    return entries


def build_atlas(
    entries: list[tuple[str, str, Image.Image]],
    output_directory: Path,
    slug: str,
    frame_size: tuple[int, int],
    columns: int,
    padding: int,
) -> tuple[Path, Path]:
    """Pack normalized frames and write Phaser atlas JSON metadata."""

    frame_width, frame_height = frame_size
    rows = math.ceil(len(entries) / columns)
    atlas_width = padding + columns * (frame_width + padding)
    atlas_height = padding + rows * (frame_height + padding)
    atlas = Image.new("RGBA", (atlas_width, atlas_height), (0, 0, 0, 0))
    atlas_frames = {}

    for index, (_, name, frame) in enumerate(entries):
        column = index % columns
        row = index // columns
        x = padding + column * (frame_width + padding)
        y = padding + row * (frame_height + padding)
        atlas.alpha_composite(frame, (x, y))
        atlas_frames[name] = {
            "frame": {"x": x, "y": y, "w": frame_width, "h": frame_height},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {
                "x": 0,
                "y": 0,
                "w": frame_width,
                "h": frame_height,
            },
            "sourceSize": {"w": frame_width, "h": frame_height},
            "pivot": {"x": 0.5, "y": 1},
        }

    image_path = output_directory / f"{slug}-atlas.png"
    data_path = output_directory / f"{slug}-atlas.json"
    atlas.save(image_path, optimize=True)
    data = {
        "frames": atlas_frames,
        "meta": {
            "app": "scripts/build_player_atlas.py",
            "version": "1.0",
            "image": image_path.name,
            "format": "RGBA8888",
            "size": {"w": atlas_width, "h": atlas_height},
            "scale": "1",
        },
    }
    with data_path.open("w", encoding="utf-8", newline="\n") as target:
        json.dump(data, target, ensure_ascii=False, indent=2)
        target.write("\n")
    return image_path, data_path


def build_contact_sheet(
    animations: dict[str, list[Image.Image]],
    output_directory: Path,
    slug: str,
    frame_size: tuple[int, int],
    background: tuple[int, int, int],
    columns: int = 8,
) -> Path:
    """Render a labeled review sheet for all generated states."""

    frame_width, frame_height = frame_size
    label_width = 118
    row_gap = 8
    header_height = 18
    state_heights = [
        header_height + math.ceil(len(frames) / columns) * frame_height + row_gap
        for frames in animations.values()
    ]
    width = label_width + columns * frame_width
    height = sum(state_heights)
    sheet = Image.new("RGB", (width, height), background)
    draw = ImageDraw.Draw(sheet)

    y = 0
    for animation_name, frames in animations.items():
        draw.text((4, y + 3), f"{animation_name} ({len(frames)})", fill=(0, 0, 0))
        frame_top = y + header_height
        for index, frame in enumerate(frames):
            column = index % columns
            row = index // columns
            x = label_width + column * frame_width
            frame_y = frame_top + row * frame_height
            backdrop = Image.new("RGBA", frame_size, (*background, 255))
            backdrop.alpha_composite(frame)
            sheet.paste(backdrop.convert("RGB"), (x, frame_y))
            draw.text((x + 2, frame_y + 2), str(index), fill=(255, 255, 255))
        y += header_height + math.ceil(len(frames) / columns) * frame_height + row_gap

    path = output_directory / f"{slug}-contact-sheet.png"
    sheet.save(path, optimize=True)
    return path


def validate_outputs(
    entries: list[tuple[str, str, Image.Image]],
    frame_size: tuple[int, int],
    animation_backgrounds: dict[str, tuple[tuple[int, int, int], ...]],
) -> None:
    """Validate size, transparency, content, and removed chroma-key pixels."""

    for animation_name, name, frame in entries:
        if frame.size != frame_size:
            raise ValueError(f"{name} has unexpected size {frame.size}")
        alpha = frame.getchannel("A")
        if alpha.getbbox() is None:
            raise ValueError(f"{name} is empty")
        if alpha.getpixel((0, 0)) or alpha.getpixel((frame.width - 1, 0)):
            raise ValueError(f"{name} touches a top corner and may be misaligned")
        backgrounds = animation_backgrounds[animation_name]
        for red, green, blue, pixel_alpha in frame.get_flattened_data():
            if pixel_alpha and (red, green, blue) in backgrounds:
                raise ValueError(f"{name} retains an opaque chroma-key pixel")


def file_digest(path: Path) -> str:
    """Return a compact deterministic digest for the generated artifact."""

    return hashlib.sha256(path.read_bytes()).hexdigest()[:16]


def main() -> None:
    """Build all configured player artifacts."""

    arguments = parse_arguments()
    config = load_config(arguments.config)
    background = tuple(config["background"])
    frame_size = tuple(config["frameSize"])
    default_source = resolve_repo_path(config["source"])
    output_directory = resolve_repo_path(config["output"])
    output_directory.mkdir(parents=True, exist_ok=True)
    frames_directory = output_directory / "frames"
    clear_frames_directory(frames_directory, output_directory)

    image_cache: dict[Path, Image.Image] = {}
    mapping_cache: dict[tuple[int, int, int], tuple[int, int, int]] = {}
    palette = build_palette(config, background, image_cache)
    animations: dict[str, list[Image.Image]] = {}
    animation_backgrounds: dict[str, tuple[tuple[int, int, int], ...]] = {}

    for animation_name, definition in config["animations"].items():
        animation_backgrounds[animation_name] = resolve_backgrounds(definition, background)
        if "bodyPartsCompose" in definition:
            frames = compose_body_parts_animation(
                definition,
                background,
                frame_size,
                palette,
                mapping_cache,
                image_cache,
            )
        elif "compose" in definition:
            frames = compose_animation(definition, animations, frame_size)
        else:
            frames = extract_animation(
                definition,
                default_source,
                background,
                frame_size,
                palette,
                mapping_cache,
                image_cache,
            )
        if not frames:
            raise ValueError(f"Animation {animation_name} has no frames")
        animations[animation_name] = frames

    entries = save_frames(animations, frames_directory)
    validate_outputs(entries, frame_size, animation_backgrounds)
    atlas_config = config.get("atlas", {})
    image_path, data_path = build_atlas(
        entries,
        output_directory,
        config["slug"],
        frame_size,
        atlas_config.get("columns", 10),
        atlas_config.get("padding", 2),
    )
    contact_path = build_contact_sheet(
        animations,
        output_directory,
        config["slug"],
        frame_size,
        background,
    )

    print(f"Built {len(entries)} {config['name']} frames")
    print(f"Atlas image: {image_path.relative_to(ROOT)} [{file_digest(image_path)}]")
    print(f"Atlas data:  {data_path.relative_to(ROOT)} [{file_digest(data_path)}]")
    print(f"Contact:     {contact_path.relative_to(ROOT)} [{file_digest(contact_path)}]")


if __name__ == "__main__":
    main()
