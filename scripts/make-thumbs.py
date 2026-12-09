"""Small WebP thumbnails for app-library screens (grids load these; the screen page keeps the full capture).

public/assets/app-library/screens/<id>.webp (1320 px wide) -> public/assets/app-library/thumbs/<id>.webp (420 px).
Skips thumbnails that are newer than their source. Run after importing screens: python3 scripts/make-thumbs.py
"""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image

SRC = Path('public/assets/app-library/screens')
DST = Path('public/assets/app-library/thumbs')
WIDTH = 420

def one(src: Path):
    dst = DST / src.name
    if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
        return 0
    with Image.open(src) as im:
        h = round(im.height * WIDTH / im.width)
        im.convert('RGB').resize((WIDTH, h), Image.LANCZOS).save(dst, 'WEBP', quality=74, method=5)
    return 1

if __name__ == '__main__':
    DST.mkdir(parents=True, exist_ok=True)
    files = sorted(SRC.glob('*.webp'))
    with ProcessPoolExecutor() as ex:
        made = sum(ex.map(one, files, chunksize=32))
    print(f'{made} thumbnails made, {len(files)} screens')
