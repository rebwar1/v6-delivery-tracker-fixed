from PIL import Image, ImageDraw, ImageFont

BG = (20, 24, 31)        # asphalt
ACCENT = (255, 201, 60)  # signal yellow
ACCENT_TEXT = (42, 33, 6)

def make_icon(size, path):
    img = Image.new('RGB', (size, size), BG)
    draw = ImageDraw.Draw(img)

    # Rounded square accent panel
    pad = int(size * 0.16)
    radius = int(size * 0.18)
    draw.rounded_rectangle([pad, pad, size - pad, size - pad], radius=radius, fill=ACCENT)

    # Draw a simple "ledger strip" mark: a bold R-like route mark
    # Use three horizontal bars of varying length to suggest a ledger/list
    bar_h = int(size * 0.07)
    gap = int(size * 0.06)
    start_x = int(size * 0.30)
    widths = [0.40, 0.28, 0.34]
    y = int(size * 0.36)
    for w in widths:
        bar_w = int(size * w)
        draw.rounded_rectangle(
            [start_x, y, start_x + bar_w, y + bar_h],
            radius=bar_h // 2,
            fill=ACCENT_TEXT
        )
        y += bar_h + gap

    img.save(path)

make_icon(192, '/home/claude/delivery-tracker/public/icons/icon-192.png')
make_icon(512, '/home/claude/delivery-tracker/public/icons/icon-512.png')
print('done')
