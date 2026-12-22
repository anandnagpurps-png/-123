from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Inches, Pt

path = "presentation/Atlas_Rasteniy_presentation.pptx"
prs = Presentation(path)

prs.core_properties.title = "Атлас растений — Экотропа"
prs.core_properties.author = "Романюк Давид Витальевич"
prs.core_properties.subject = "Учебный проект, 9А"

if not prs.slides:
    raise SystemExit("В презентации нет слайдов")

slide = prs.slides[0]

# Remove the extra credit textbox from the previous version, if present.
for shape in list(slide.shapes):
    if getattr(shape, "has_text_frame", False):
        if "Автор: Романюк Давид Витальевич" in shape.text:
            shape._element.getparent().remove(shape._element)

def add_field_text(left, top, width, text):
    box = slide.shapes.add_textbox(
        Inches(left), Inches(top), Inches(width), Inches(0.34)
    )
    tf = box.text_frame
    tf.clear()
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = Inches(0.01)
    tf.margin_right = Inches(0.01)
    tf.margin_top = 0
    tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.LEFT
    p.space_before = Pt(0)
    p.space_after = Pt(0)
    run = p.add_run()
    run.text = text
    run.font.name = "Arial"
    run.font.size = Pt(14)
    run.font.color.rgb = RGBColor(255, 255, 255)

# Fill the existing white underline fields instead of adding a second caption.
# Coordinates are aligned to the author and class lines on the title slide.
add_field_text(1.86, 6.00, 2.70, "Романюк Давид Витальевич")
add_field_text(5.83, 6.00, 0.85, "9А")

prs.save(path)
print("Автор и класс вписаны в белые поля на первом слайде.")
