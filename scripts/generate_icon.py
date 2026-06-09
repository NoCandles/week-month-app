"""
Generate application icon for 周报生成器 (Weekly Report Generator)
v2: Bolder "W" + calendar/week indicator
"""

import math
from pathlib import Path
from PIL import Image, ImageDraw

RESOURCES = Path(__file__).parent.parent / "resources"
SIZES = [256, 128, 64, 48, 32, 16]
BASE_SIZE = 1024


def lerp_color(c1, c2, t):
    r1, g1, b1 = int(c1[1:3], 16), int(c1[3:5], 16), int(c1[5:7], 16)
    r2, g2, b2 = int(c2[1:3], 16), int(c2[3:5], 16), int(c2[5:7], 16)
    return (
        int(r1 + (r2 - r1) * t),
        int(g1 + (g2 - g1) * t),
        int(b1 + (b2 - b1) * t),
    )


def draw_rounded_rect_gradient(img, x0, y0, x1, y1, radius, color_start, color_end, angle_deg=135):
    """Draw a filled rounded rect with diagonal gradient."""
    w_img, h_img = img.size
    rad = math.radians(angle_deg)
    for y in range(max(0, y0), min(h_img, y1)):
        for x in range(max(0, x0), min(w_img, x1)):
            # Check corners
            in_c = False
            cx_, cy_ = 0, 0
            cr = radius
            if x < x0 + cr and y < y0 + cr:
                cx_, cy_ = x0 + cr, y0 + cr; in_c = True
            elif x > x1 - cr and y < y0 + cr:
                cx_, cy_ = x1 - cr, y0 + cr; in_c = True
            elif x < x0 + cr and y > y1 - cr:
                cx_, cy_ = x0 + cr, y1 - cr; in_c = True
            elif x > x1 - cr and y > y1 - cr:
                cx_, cy_ = x1 - cr, y1 - cr; in_c = True
            if in_c:
                if (x - cx_)**2 + (y - cy_)**2 > cr*cr:
                    continue
            # Diagonal gradient t
            t = ((x - x0) / max(1, x1 - x0) + (y - y0) / max(1, y1 - y0)) / 2
            r, g, b = lerp_color(color_start, color_end, min(1, max(0, t)))
            img.putpixel((x, y), (r, g, b, 255))


def create_icon(size):
    s = size
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))

    margin = int(s * 0.04)
    radius = int(s * 0.20)

    # --- Background squircle: violet → coral gradient ---
    draw_rounded_rect_gradient(img, margin, margin, s - margin, s - margin,
                                radius, "#7c3aed", "#f43f5e")

    draw = ImageDraw.Draw(img)

    # --- Glass highlight (top-left area) ---
    hl_size = int(s * 0.52)
    hl_r = int(s * 0.18)
    overlay = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.rounded_rectangle(
        [(margin + int(s * 0.02), margin + int(s * 0.02)),
         (hl_size, hl_size)],
        radius=hl_r, fill=(255, 255, 255, 55))
    img = Image.alpha_composite(img, overlay)

    # Second smaller highlight
    overlay2 = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    od2 = ImageDraw.Draw(overlay2)
    od2.rounded_rectangle(
        [(margin + int(s * 0.06), margin + int(s * 0.22)),
         (int(s * 0.36), int(s * 0.58))],
        radius=int(s * 0.10), fill=(255, 255, 255, 30))
    img = Image.alpha_composite(img, overlay2)

    # Re-create draw context after alpha_composite
    draw = ImageDraw.Draw(img)

    # --- Inner border glow ---
    draw.rounded_rectangle(
        [(margin, margin), (s - margin - 1, s - margin - 1)],
        radius=radius, outline=(255, 255, 255, 55),
        width=max(1, int(s * 0.005)))

    # === "W" letter — bold, centered, white ===
    # W takes up ~60% width, ~50% height of inner area
    wx_left = int(s * 0.14)
    wx_right = s - int(s * 0.14)
    wy_top = int(s * 0.22)
    wy_bottom = int(s * 0.78)

    ww = wx_right - wx_left
    wh = wy_bottom - wy_top

    # W as thick strokes using polygon fills
    stroke_w = max(6, int(s * 0.075))  # Bold!

    # 5 key points of W
    p_tl = (wx_left, wy_top)           # top-left
    p_ml = (wx_left + ww * 0.22, wy_bottom)   # mid-left bottom
    p_mc = (wx_left + ww * 0.50, wy_top + wh * 0.38)  # middle top
    p_mr = (wx_left + ww * 0.78, wy_bottom)   # mid-right bottom
    p_tr = (wx_right, wy_top)          # top-right

    def thick_line(p1, p2, w, color, glow=False):
        """Draw a thick line segment."""
        dx = p2[0] - p1[0]
        dy = p2[1] - p1[1]
        length = math.sqrt(dx*dx + dy*dy)
        if length == 0: return
        nx = -dy / length
        ny = dx / length
        hw = w / 2
        points = [
            (p1[0] + nx*hw, p1[1] + ny*hw),
            (p1[0] - nx*hw, p1[1] - ny*hw),
            (p2[0] - nx*hw, p2[1] - ny*hw),
            (p2[0] + nx*hw, p2[1] + ny*hw),
        ]
        if glow:
            draw.polygon(points, fill=color)

    # Draw W shadow/glow first
    glow_off = max(2, int(s * 0.008))
    glow_pairs = [(p_tl, p_ml), (p_ml, p_mc), (p_mc, p_mr), (p_mr, p_tr)]
    for gp1, gp2 in glow_pairs:
        g1 = (gp1[0] + glow_off, gp1[1] + glow_off)
        g2 = (gp2[0] + glow_off, gp2[1] + glow_off)
        thick_line(g1, g2, stroke_w + max(2, int(s * 0.01)), (100, 60, 180, 80), glow=True)
        thick_line(g1, g2, stroke_w + max(2, int(s * 0.01)), (100, 60, 180, 80), glow=True)

    # Draw main W strokes (white)
    w_color = (255, 255, 255, 245)
    pairs = [(p_tl, p_ml), (p_ml, p_mc), (p_mc, p_mr), (p_mr, p_tr)]
    for pp1, pp2 in pairs:
        thick_line(pp1, pp2, stroke_w, w_color)
        thick_line(pp1, pp2, stroke_w, w_color)

    # Round caps at endpoints
    cap_r = stroke_w // 2 + 2
    for pt in [p_tl, p_mc, p_tr]:
        draw.ellipse(
            [(pt[0]-cap_r, pt[1]-cap_r), (pt[0]+cap_r, pt[1]+cap_r)],
            fill=w_color)

    # === Calendar/Week badge at bottom ===
    # A small horizontal bar with "W" text feel
    bar_y = int(s * 0.82)
    bar_h = int(s * 0.08)
    bar_x1 = int(s * 0.28)
    bar_x2 = s - int(s * 0.28)

    # Bar background (dark translucent)
    bar_overlay = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bar_overlay)
    bd.rounded_rectangle(
        [(bar_x1, bar_y), (bar_x2, bar_y + bar_h)],
        radius=bar_h // 2, fill=(0, 0, 0, 90))
    img = Image.alpha_composite(img, bar_overlay)
    draw = ImageDraw.Draw(img)

    # Mint green dots on the bar (like week dots)
    dot_count = 7
    dot_spacing = (bar_x2 - bar_x1) // (dot_count + 1)
    dot_radius = max(2, bar_h // 3)

    # Highlight one dot (center = current week indicator)
    for i in range(dot_count):
        dx = bar_x1 + dot_spacing * (i + 1)
        dy = bar_y + bar_h // 2
        dr = dot_radius
        if i == 3:  # Center dot highlighted
            # Glow
            draw.ellipse([(dx-dr-2, dy-dr-2), (dx+dr+2, dy+dr+2)], fill=(5, 200, 130, 120))
            draw.ellipse([(dx-dr, dy-dr), (dx+dr, dy+dr)], fill=(5, 220, 150, 255))
        else:
            draw.ellipse([(dx-dr, dy-dr), (dx+dr, dy+dr)], fill=(220, 230, 240, 190))

    return img


def main():
    RESOURCES.mkdir(parents=True, exist_ok=True)

    print(f"Generating base icon at {BASE_SIZE}x{BASE_SIZE}...")
    base = create_icon(BASE_SIZE)

    base.save(RESOURCES / "icon.png", format="PNG")
    print(f"  Saved resources/icon.png ({BASE_SIZE}x{BASE_SIZE})")

    ico_images = []
    for sz in SIZES:
        resized = base.resize((sz, sz), Image.LANCZOS)
        fname = RESOURCES / f"icon-{sz}.png"
        resized.save(fname, format="PNG")
        print(f"  Saved {fname} ({sz}x{sz})")
        ico_images.append(resized)

    ico_path = RESOURCES / "icon.ico"
    ico_images[0].save(
        ico_path, format="ICO",
        sizes=[(sz, sz) for sz in SIZES],
        append_images=ico_images[1:],
    )
    print(f"  Saved {ico_path}")
    print(f"\nDone! Generated {len(SIZES)+2} icon files.")


if __name__ == "__main__":
    main()
