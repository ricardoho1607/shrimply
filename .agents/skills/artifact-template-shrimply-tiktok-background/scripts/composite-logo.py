"""Paste the original logo onto a clean background without AI redrawing."""

import argparse
from pathlib import Path

from PIL import Image


def composite_logo(background_path, logo_path, output_path):
    background = Image.open(background_path).convert("RGBA")
    logo = Image.open(logo_path).convert("RGBA")
    bounds = logo.getchannel("A").getbbox()
    if bounds is None:
        raise ValueError("Logo is entirely transparent")
    logo = logo.crop(bounds)
    width, height = background.size
    # Leave room for the topic heading underneath the saved header.
    scale = min(width * 0.27 / logo.width, height * 0.079 / logo.height)
    dimensions = (max(1, round(logo.width * scale)), max(1, round(logo.height * scale)))
    logo = logo.resize(dimensions, Image.Resampling.LANCZOS)
    position = (round(width * 0.066), round(height * 0.019))
    background.alpha_composite(logo, position)
    output = Path(output_path)
    if output.exists():
        raise FileExistsError(f"Choose a new output filename: {output}")
    output.parent.mkdir(parents=True, exist_ok=True)
    background.save(output, format="PNG")
    return dimensions, position


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--background", required=True, help="PNG with a blank header")
    parser.add_argument("--logo", required=True, help="Original transparent logo PNG")
    parser.add_argument("--output", required=True, help="New destination PNG")
    args = parser.parse_args()
    dimensions, position = composite_logo(args.background, args.logo, args.output)
    print(f"Original logo pasted at {position}, size {dimensions}. Saved: {args.output}")
