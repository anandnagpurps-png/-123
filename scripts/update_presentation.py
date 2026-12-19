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
# Add a distinct author credit near the bottom of the title slide.
left = Inches(0.55)
top = prs.slide_height - Inches(0.78)
width = prs.slide_width - Inches(1.1)
height = Inches(0.55)
box = slide.shapes.add_textbox(left, top, width, height)
tf = box.text_frame
tf.clear()
tf.vertical_anchor = MSO_ANCHOR.MIDDLE
tf.margin_left = Inches(0.08)
tf.margin_right = Inches(0.08)
tf.margin_top = Inches(0.02)
tf.margin_bottom = Inches(0.02)
p = tf.paragraphs[0]
p.alignment = PP_ALIGN.CENTER
run = p.add_run()
run.text = "Автор: Романюк Давид Витальевич  •  Класс: 9А"
run.font.name = "Arial"
run.font.size = Pt(16)
run.font.bold = True
run.font.color.rgb = RGBColor(35, 91, 48)

prs.save(path)
print("Автор и класс добавлены на первый слайд; метаданные обновлены.")
