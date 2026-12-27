#!/usr/bin/env python3
"""Build Sinan Shereef's ATS-friendly one-page resume (DOCX + PDF) for the portfolio.

Source of truth: original resume PDF plus the current role supplied by Sinan
(AI Intern at Saasvaap Techies). No start date, location, tools or outcomes have
been invented for the current role; add them here when Sinan provides them.
"""
import docx
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import copy, subprocess
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "resume"
OUT_DIR.mkdir(parents=True, exist_ok=True)
OUT = str(OUT_DIR / "Sinan_Shereef_Resume.docx")
FONT = "Calibri"
NAVY = RGBColor(0x1F, 0x38, 0x64)
LINK = RGBColor(0x05, 0x63, 0xC1)
GREY = RGBColor(0x33, 0x33, 0x33)
BODY_PT = 10.2

doc = Document()
sec = doc.sections[0]
sec.page_width = Inches(8.27)
sec.page_height = Inches(11.69)
sec.top_margin = Inches(0.38)
sec.bottom_margin = Inches(0.32)
sec.left_margin = Inches(0.5)
sec.right_margin = Inches(0.5)

# Base style
st = doc.styles["Normal"]
st.font.name = FONT
st.font.size = Pt(BODY_PT)
st.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
pf = st.paragraph_format
pf.space_before = Pt(0)
pf.space_after = Pt(0)
pf.line_spacing = 1.0


def set_font(run, size=BODY_PT, bold=False, italic=False, color=None):
    run.font.name = FONT
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    if color is not None:
        run.font.color.rgb = color
    rPr = run._element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    rFonts.set(qn("w:ascii"), FONT)
    rFonts.set(qn("w:hAnsi"), FONT)


def add_hyperlink(paragraph, url, text, size=BODY_PT, bold=False, color=LINK):
    part = paragraph.part
    r_id = part.relate_to(
        url,
        "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink",
        is_external=True,
    )
    hl = OxmlElement("w:hyperlink")
    hl.set(qn("r:id"), r_id)
    new_run = OxmlElement("w:r")
    rPr = OxmlElement("w:rPr")
    rFonts = OxmlElement("w:rFonts")
    rFonts.set(qn("w:ascii"), FONT)
    rFonts.set(qn("w:hAnsi"), FONT)
    rPr.append(rFonts)
    c = OxmlElement("w:color")
    c.set(qn("w:val"), str(color))
    rPr.append(c)
    sz = OxmlElement("w:sz")
    sz.set(qn("w:val"), str(int(size * 2)))
    rPr.append(sz)
    if bold:
        rPr.append(OxmlElement("w:b"))
    u = OxmlElement("w:u")
    u.set(qn("w:val"), "single")
    rPr.append(u)
    new_run.append(rPr)
    t = OxmlElement("w:t")
    t.text = text
    t.set(qn("xml:space"), "preserve")
    new_run.append(t)
    hl.append(new_run)
    paragraph._p.append(hl)
    return hl


def para(space_before=0, space_after=0, align=None, left_indent=None, first_line=None, keep_together=False):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.0
    if align is not None:
        p.alignment = align
    if left_indent is not None:
        p.paragraph_format.left_indent = Inches(left_indent)
    if first_line is not None:
        p.paragraph_format.first_line_indent = Inches(first_line)
    if keep_together:
        p.paragraph_format.keep_together = True
    return p


def bottom_border(p, color="1F3864", sz=8):
    pPr = p._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), str(sz))
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), color)
    pBdr.append(bottom)
    pPr.append(pBdr)


def section(title, space_before=6.5):
    p = para(space_before=space_before, space_after=2.5)
    r = p.add_run(title.upper())
    set_font(r, size=10.3, bold=True, color=NAVY)
    p.paragraph_format.keep_with_next = True
    bottom_border(p)
    return p


def bullet(runs, space_after=0.9):
    """runs: list of (text, bold) tuples; adds a manual bullet with hanging indent."""
    p = para(space_after=space_after, left_indent=0.19, first_line=-0.19)
    p.paragraph_format.tab_stops.add_tab_stop(Inches(0.19))
    r = p.add_run("•\t")
    set_font(r)
    for text, bold in runs:
        r = p.add_run(text)
        set_font(r, bold=bold)
    return p


# ---------------- HEADER ----------------
p = para(space_after=0, align=WD_ALIGN_PARAGRAPH.CENTER)
r = p.add_run("SINAN SHEREEF")
set_font(r, size=21, bold=True, color=RGBColor(0x11, 0x11, 0x11))

p = para(space_before=1, space_after=1.5, align=WD_ALIGN_PARAGRAPH.CENTER)
r = p.add_run("AI / ML Engineer  |  AI Intern @ Saasvaap Techies  |  Generative AI, RAG, Agentic AI")
set_font(r, size=10.4, bold=True, color=NAVY)

p = para(space_after=0, align=WD_ALIGN_PARAGRAPH.CENTER)
r = p.add_run("Mannar, Alappuzha, Kerala  |  +91 6282567342  |  ")
set_font(r, size=9.3, color=GREY)
add_hyperlink(p, "mailto:sinanshareeff@gmail.com", "sinanshareeff@gmail.com", size=9.3)

p = para(space_after=0, align=WD_ALIGN_PARAGRAPH.CENTER)
add_hyperlink(p, "https://linkedin.com/in/sinanshereef", "linkedin.com/in/sinanshereef", size=9.3)
r = p.add_run("  |  ")
set_font(r, size=9.3, color=GREY)
add_hyperlink(p, "https://github.com/sinanshereef", "github.com/sinanshereef", size=9.3)
r = p.add_run("  |  ")
set_font(r, size=9.3, color=GREY)
add_hyperlink(p, "https://kaggle.com/sinanshereef", "kaggle.com/sinanshereef", size=9.3)

# ---------------- PROFILE ----------------
section("Profile", space_before=7)
p = para(space_after=0)
r = p.add_run(
    "B.Tech Computer Science graduate (2025) who builds LLM applications and machine learning services that are reliable, not "
    "just working demos. Currently an AI Intern at Saasvaap Techies. Hands-on with RAG, LangGraph agents, MCP servers, QLoRA fine-tuning, "
    "computer vision and FastAPI-served ML on real-world data. Completed a 9-month Data Science internship at Luminar Technolab delivering "
    "computer vision and ML solutions. Seeking an ML / AI Engineer role to ship production-grade AI systems."
)
set_font(r)

# ---------------- SKILLS ----------------
section("Skills")
skills = [
    ("Generative AI & LLMs: ", "RAG, Corrective RAG, LangChain, LangGraph, MCP (FastMCP), LLM Fine-Tuning (LoRA, QLoRA, PEFT, Unsloth), Prompt Engineering, Hugging Face Transformers, Gemini API, Ollama, ChromaDB (Vector Database), Embeddings, FAISS"),
    ("Machine Learning & Deep Learning: ", "Scikit-learn, TensorFlow, Random Forest, Regression, Classification, Feature Engineering, CNN, LSTM, Transfer Learning, NLP, SVM, KNN"),
    ("Computer Vision: ", "OpenCV, YOLOv8, MediaPipe, Tesseract OCR"),
    ("Programming & Backend: ", "Python, SQL, FastAPI, REST APIs, Pydantic, Git, GitHub"),
    ("Data & Visualization: ", "Pandas, NumPy, Matplotlib, Seaborn, Plotly, Power BI, Streamlit"),
    ("Tools: ", "Jupyter Notebook, Google Colab, Kaggle, VS Code, Claude Code"),
]
for lab, body in skills:
    p = para(space_after=0.6)
    r = p.add_run(lab)
    set_font(r, bold=True)
    r = p.add_run(body)
    set_font(r)

# ---------------- EXPERIENCE ----------------
section("Experience")
p = para(space_after=1.5)
r = p.add_run("AI Intern | Saasvaap Techies")
set_font(r, size=10.4, bold=True)
r = p.add_run("  |  Present")
set_font(r, size=10.2)
p = para(space_after=1.5)
r = p.add_run("Data Science Intern | Luminar Technolab, Kochi, Kerala")
set_font(r, size=10.4, bold=True)
r = p.add_run("  |  Jul 2025 - Mar 2026")
set_font(r, size=10.2)

bullet([("Trained on Python, Advanced Python, SQL and Exploratory Data Analysis (EDA), applying them to real-world structured and unstructured datasets.", False)])
bullet([("Built and deployed machine learning and deep learning models across the full pipeline: data collection, preprocessing, feature engineering, training, evaluation and deployment.", False)])
bullet([("Developed real-time computer vision applications for object detection and tracking using OpenCV, MediaPipe and YOLO.", False)])
bullet([("Created interactive Streamlit and Power BI dashboards that turned model outputs into stakeholder-ready reports.", False)], space_after=0)

# ---------------- PROJECTS ----------------
section("Projects")

GH = "https://github.com/sinanshereef/"


def project_header(title, repo, rest):
    p = para(space_before=2.2, space_after=1.2)
    p.paragraph_format.keep_with_next = True
    if repo:
        add_hyperlink(p, GH + repo, title, size=10.4, bold=True, color=RGBColor(0x11, 0x11, 0x11))
    else:
        r = p.add_run(title)
        set_font(r, size=10.4, bold=True, color=RGBColor(0x11, 0x11, 0x11))
    if rest:
        r = p.add_run("  |  " + rest)
        set_font(r)
    if repo:
        r = p.add_run("  |  ")
        set_font(r, size=9.2, color=GREY)
        add_hyperlink(p, GH + repo, "Code", size=9.2)
    return p


project_header("ReflectRAG: Self-Correcting Knowledge Assistant", "ReflectRAG-FullStack",
               "Python, LangGraph, LangChain, Gemini API, ChromaDB")
bullet([("Built a self-correcting RAG agent as a LangGraph state machine (retrieve, grade, rewrite, generate) with conditional routing, going beyond single-pass RAG.", False)])
bullet([("Added an LLM-as-judge relevance grader that filters irrelevant chunks and triggers query rewriting, capped at 2 retries to guarantee termination and reduce hallucination from noisy context.", False)])
bullet([("Indexed PDF/TXT documents in a persistent ChromaDB store (1000-character chunks, 150 overlap); answers use only retrieved context, cite source documents and fall back to \"I don't know\".", False)])

project_header("MalayalamTokenLens: Tokenizer Cost MCP Server", "malayalam_tokenlens",
               "Python, FastMCP, tiktoken, Hugging Face Tokenizers")
bullet([("Built an MCP server with four tools that compare Malayalam and English token counts across LLM tokenizers, reporting cost multiplier and context-window impact.", False)])

project_header("LoRAForge: QLoRA Fine-Tuning on Llama", None,
               "Python, Unsloth, Hugging Face, PEFT, Google Colab")
bullet([("Fine-tuned an open-source Llama model using Unsloth with 4-bit NF4 quantization, tuned LoRA rank/alpha and target modules, gradient checkpointing and an 8-bit optimizer, so training fits on a free-tier T4 GPU.", False)])

project_header("GridCast: F1 Podium Prediction API", "GridCast",
               "Python, FastAPI, Scikit-learn, Pydantic")
bullet([("Built a FastAPI-based F1 podium prediction API using Random Forest, leveraging starting-grid position and driver/team form features derived from 2014–2025 race data.", False)])
bullet([("Developed time-based model evaluation with a 2024–2025 test set and REST endpoints for driver, race-grid, and CSV-based podium probability predictions.", False)])

project_header("Wax Museum Challenge", "Wax-Museum-Challenge", "Python, MediaPipe, OpenCV")
bullet([("Built a multiplayer, real-time pose-detection game using MediaPipe Pose and OpenCV.", False)])

# ---------------- EDUCATION ----------------
section("Education")
p = para(space_after=1)
r = p.add_run("B.Tech Computer Science Engineering | Indira Gandhi Institute of Engineering and Technology, Kothamangalam")
set_font(r, bold=True)
r = p.add_run("  |  Graduated: 2025  |  No Arrears")
set_font(r)
p = para(space_after=0)
r = p.add_run("Relevant Coursework: ")
set_font(r, bold=True)
r = p.add_run("Machine Learning, Neural Networks, Data Structures and Algorithms, Data Visualization, Python Programming")
set_font(r)

# ---------------- CERTIFICATIONS ----------------
section("Certifications")
bullet([("Advanced Diploma in Artificial Intelligence and Machine Learning, Skill Development Council Canada", False)], space_after=0)

# Core properties
doc.core_properties.title = "Sinan Shereef – AI/ML Engineer Resume"
doc.core_properties.author = "Sinan Shereef"
doc.core_properties.subject = "Resume"
doc.save(OUT)
print("Saved", OUT)
try:
    subprocess.run(["libreoffice", "--headless", "--convert-to", "pdf", "--outdir", str(OUT_DIR), OUT], check=True)
    print("Saved", OUT_DIR / "Sinan_Shereef_Resume.pdf")
except Exception as exc:
    print("PDF conversion skipped:", exc)
