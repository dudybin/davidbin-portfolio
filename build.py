#!/usr/bin/env python3
"""Builds index.html + the five project pages from the shared partials."""
import pathlib
import re

HERE = pathlib.Path(__file__).parent
MENU = (HERE / "_menu.html").read_text(encoding="utf-8")
FOOTER = (HERE / "_footer.html").read_text(encoding="utf-8")

ASSET_VER = "95"   # bump when style.css or site.js change, to beat caches

# The Tools & AI page: "live" shows it, "off" removes the page, its menu item
# and its home section.
TOOLS_AI = "live"

# Home page opening: "scene" = David's 3D scene (assets/hero3d), "picture" = the older control-room picture.
HERO = "scene"

MENU = MENU.replace("{TOOLS_ITEM}", "" if TOOLS_AI == "off" else
    '        <li><a href="tools-ai.html" data-page="tools-ai">AI-FIRST TOOLS</a></li>\n')

CV = f"assets/pages/David_Bin_CV.pdf?v={ASSET_VER}"

FONTS = (
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
    '<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@600;700&'
    'family=Roboto:wght@300;400;700&display=swap" rel="stylesheet">'
)


def shell(title, body, desc):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
{FONTS}
<link rel="stylesheet" href="style.css?v={ASSET_VER}">
</head>
<body>
{MENU}
{body}
{FOOTER}
<script src="site.js?v={ASSET_VER}"></script>
</body>
</html>
"""


# The home page, in order. The first button is the main link for the panel.
PANELS = [
    dict(id="unreal", img=f"assets/home/unreal.jpg?v={ASSET_VER}", kicker="Unreal",
         sub="Virtual production", pos="85% 40%",   # crop: keeps the monitors, head and hands
         buttons=[("View", "unreal-for-vp.html")]),
    dict(id="unity", img="assets/home/unity.jpg", kicker="Unity",
         sub="AR and real-time 3D", soft=True,   # dark picture, needs less shade
         buttons=[("View", "unity.html"), ("Walmart AR", "walmart-ar.html")]),
    dict(id="architecture", img="assets/home/architecture.jpg", kicker="Architecture",
         sub="Architectural visualization", pos="35% 50%",   # chair further right
         buttons=[("View", "architecture.html")]),
    dict(id="amdocs", img="assets/home/amdocs.jpg", kicker="Amdocs",
         sub="Marketing motion and 3D",
         buttons=[("APS Support", "aps-support.html"), ("Cloud Services", "cloud-services.html")]),
    dict(id="reel", img="assets/home/reel.jpg", kicker="Motion &amp; 3D Reel",
         sub="Earlier motion and 3D work",
         buttons=[("Watch", "showreel.html")]),
]

# The scene's own three buttons, in a centred row under it (they would cover panels inside it).
# The posters show the exact frame the scene starts on, one per shape of its box
# (_handoff/hero3d/make_posters.py).
# site.js starts the scene (the iframe has data-src, not src) and passes each click on by position, so keep the scene's order.
SCENE_KEYS = """  <div class="scene__keys" role="group" aria-label="3D scene controls">
    <button type="button">New terrain</button>
    <button type="button">Wireframe</button>
    <button type="button">Pulse core</button>
  </div>
"""

STAGE_FRAME = "assets/home/vp-stage.jpg"   # opening section only


def _bg(img):
    return f"--bg:url('{img}');--bg-m:url('{img.replace('assets/', 'assets/m/')}')"


def _buttons(buttons):
    return "\n".join(f'      <a class="btn" href="{href}">{label}</a>' for label, href in buttons)


def build_index():
    ids = [("intro", "Intro")]
    if TOOLS_AI != "off":
        ids.append(("tools", "AI-First Tools"))
    ids += [(p["id"], p["kicker"]) for p in PANELS]
    dots = "\n".join(f'    <li><a href="#{i}" aria-label="{label}"></a></li>' for i, label in ids)

    if HERO == "scene":
        # phones in portrait get the scene's opening screen only (#teaser: after the # so that both
        # pages share one cached file). A mouse gets the scene's wider resting view, so its own pictures
        # (poster-desk*), chosen by the same condition as in the scene
        cls, visual = "panel intro intro--scene", f"""  <div class="scene" id="scene" data-ahead="assets/hero3d/poster-full.webp?v={ASSET_VER} assets/hero3d/strip-1.webp?v={ASSET_VER} assets/hero3d/strip-2.webp?v={ASSET_VER}">
    <iframe data-src="assets/hero3d/index.html?v={ASSET_VER}#teaser" title="Interactive 3D console: a neural core wired to code, node graph and live terrain panels"></iframe>
    <picture>
      <source media="(max-width:600px) and (orientation:portrait)" srcset="assets/hero3d/poster-phone.webp?v={ASSET_VER}">
      <source media="(hover:hover) and (pointer:fine) and (max-width:900px) and (max-aspect-ratio:36/25), (hover:hover) and (pointer:fine) and (max-aspect-ratio:11/10)" srcset="assets/hero3d/poster-desk-mid.webp?v={ASSET_VER}">
      <source media="(hover:hover) and (pointer:fine) and (min-width:901px) and (min-resolution:1.5dppx)" srcset="assets/hero3d/poster-desk-2x.webp?v={ASSET_VER}">
      <source media="(hover:hover) and (pointer:fine)" srcset="assets/hero3d/poster-desk.webp?v={ASSET_VER}">
      <source media="(max-width:900px) and (max-aspect-ratio:36/25), (max-aspect-ratio:11/10)" srcset="assets/hero3d/poster-mid.webp?v={ASSET_VER}">
      <source media="(min-width:901px) and (min-resolution:1.5dppx)" srcset="assets/hero3d/poster-wide-2x.webp?v={ASSET_VER}">
      <img src="assets/hero3d/poster-wide.webp?v={ASSET_VER}" width="2736" height="760" alt="" fetchpriority="high">
    </picture>
    <div class="scene__rail"><div class="scene__load" role="status" data-text="Loading 3D scene"><span></span><i></i></div></div>
  </div>
{SCENE_KEYS}  <div class="scene__more"><a class="btn" href="scene.html">Open full scene</a></div>"""
    else:
        cls, visual = "panel intro", f"""  <a class="intro__frame" href="unreal-for-vp.html"><img src="{STAGE_FRAME}" width="1631" height="916" alt="Virtual studio set with a presenter, built in Unreal Engine"></a>"""

    sections = [f"""<section class="{cls}" id="intro">
  <div class="intro__wash" style="{_bg('assets/pages/pages-bg.jpg').replace('assets/m/pages/', 'assets/m/')}"></div>
  <div class="intro__copy">
    <h1 class="intro__name">David Bin</h1>
    <p class="intro__title">AI-First Senior Technical Artist</p>
    <p class="intro__tag">I build Unity tools and AI pipelines for real-time 3D.</p>
    <div class="btns">
      <a class="btn btn--solid" href="#{ids[1][0]}">View work</a>
      <a class="btn" href="{CV}" download="David_Bin_CV.pdf">Download CV</a>
      <a class="btn" href="contact.html">Contact</a>
    </div>
  </div>
{visual}
</section>"""]

    if TOOLS_AI != "off":
        cards = "\n".join(f'      <li><h3>{t["name"]}</h3><p>{t["short"]}</p></li>' for t in TOOLS)
        # phones: one link per tool; the CSS shows either this list or the cards
        rows = "\n".join(
            f'      <li><a class="toolrow" href="tools-ai.html#{slug(t)}"><span class="toolrow__text">'
            f'<strong>{t["row"][0]}</strong> <span>{t["row"][1]}</span></span></a></li>' for t in TOOLS)
        sections.append(f"""<section class="panel toolset" id="tools">
  <h2 class="kicker">AI-First Tools</h2>
  <p class="sub">Tools and AI workflows for creative teams</p>
  <ul class="toolset__list">
{cards}
  </ul>
  <ul class="toolset__rows" role="list">
{rows}
  </ul>
  <div class="btns">
    <a class="btn" href="tools-ai.html">View</a>
  </div>
</section>""")

    for p in PANELS:
        cls = "panel panel--pic" + (" panel--soft" if p.get("soft") else "")
        pos = f";background-position:{p['pos']}" if p.get("pos") else ""
        sections.append(f"""<section class="{cls}" id="{p["id"]}">
  <div class="panel__bg" style="{_bg(p["img"])}{pos}"></div>
  <div class="panel__copy">
    <h2 class="kicker">{p["kicker"]}</h2>
    <p class="sub">{p["sub"]}</p>
    <div class="btns">
{_buttons(p["buttons"])}
    </div>
  </div>
</section>""")

    body = f'<ul class="dots">\n{dots}\n</ul>\n<main>\n' + "\n".join(sections) + "\n</main>"
    return shell(
        "David Bin | AI-First Senior Technical Artist",
        body,
        "David Bin, AI-First Senior Technical Artist. I build Unity tools and AI pipelines for real-time 3D.",
    )


# shown on scene.html, over the poster, only where the live scene can't run
SCENE_NOTE = "This is a still picture. The live 3D scene can’t run in this browser."

# The whole scene on its own page. The link back sits above the scene, never on it.
SCENE_PAGE = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>3D scene | David Bin</title>
<meta name="description" content="Interactive 3D scene by David Bin, AI-First Senior Technical Artist.">
{FONTS}
<link rel="stylesheet" href="style.css?v={ASSET_VER}">
</head>
<body class="scenepage">
<header><a href="index.html"><span aria-hidden="true">&larr;</span> Back to site</a></header>
<h1 class="scenepage__h1">3D scene</h1>
<div class="scene" id="scene" data-strips="assets/hero3d/strip-1.webp?v={ASSET_VER} assets/hero3d/strip-2.webp?v={ASSET_VER}">
    <iframe data-src="assets/hero3d/index.html?v={ASSET_VER}" title="Interactive 3D console: a neural core wired to code, node graph and live terrain panels"></iframe>
    <picture>
      <source media="(max-aspect-ratio:3/5)" srcset="assets/hero3d/poster-full.webp?v={ASSET_VER}">
      <source media="(max-aspect-ratio:17/20)" srcset="assets/hero3d/poster-tablet.webp?v={ASSET_VER}">
      <source media="(hover:hover) and (pointer:fine) and (max-aspect-ratio:3/2)" srcset="assets/hero3d/poster-desk-mid.webp?v={ASSET_VER}">
      <source media="(hover:hover) and (pointer:fine) and (min-width:901px) and (min-resolution:1.5dppx)" srcset="assets/hero3d/poster-desk-2x.webp?v={ASSET_VER}">
      <source media="(hover:hover) and (pointer:fine)" srcset="assets/hero3d/poster-desk.webp?v={ASSET_VER}">
      <source media="(max-aspect-ratio:3/2)" srcset="assets/hero3d/poster-mid.webp?v={ASSET_VER}">
      <source media="(min-width:901px) and (min-resolution:1.5dppx)" srcset="assets/hero3d/poster-wide-2x.webp?v={ASSET_VER}">
      <img src="assets/hero3d/poster-wide.webp?v={ASSET_VER}" width="2736" height="760" alt="" fetchpriority="high">
    </picture>
    <div class="scene__load" role="status" data-text="Loading live 3D scene"><span></span><i></i></div>
    <p class="scene__note">{SCENE_NOTE}</p>
    <noscript><p class="scene__note scene__note--on">{SCENE_NOTE}</p></noscript>
</div>
{SCENE_KEYS}<script src="site.js?v={ASSET_VER}"></script>
</body>
</html>
"""


# "short" is the home page line on desktop, taken from "built". "row" is the compact
# phone version, (name, label).
# "flow" (optional) draws the steps beside the text; ai=True marks the AI step.
# graph=True shows the flow as movable nodes (graph.js); each step then needs "info".
# A step leads to the one after it. To branch, give EVERY step next=[names] ([] = end).
TOOLS = [
    dict(name="Content tool",
         row=("Content tool", "GPT API copy"),
         short="Generates promotional copy and narrative variations with the GPT API.",
         problem="Promotional copy was written by hand from a short brief. Each text then went to "
                 "the content manager, who checked it against legal and game rules, so the team "
                 "waited through rounds of small corrections.",
         changed="The team gets several first drafts within seconds, already written to the "
                 "content manager’s rules. There are fewer corrections and less waiting, and the "
                 "tool is used in production. The content manager still reviews every text before "
                 "it goes live.",
         built="A multi-user web tool that uses the GPT API to generate promotional copy and "
               "narrative variations for the monetization team, following rules set by the "
               "content manager.",
         graph=True,
         flow=[
             dict(step="Brief", text="Pick offer type, theme and prize",
                  info="The user picks one or more offer types. The form then shows only the fields that matter, such as theme, prize or tone."),
             dict(step="Rules", text="The tool adds the content manager’s rules and a reference example",
                  info="Each offer type has its own rules for length, structure and wording. The tool adds them with a reference example, so nobody has to write a prompt."),
             dict(step="GPT API", text="Writes the copy", ai=True,
                  info="Each offer type gets its own request, and most run at the same time. Names already suggested are sent along, so new ideas don’t repeat them."),
             dict(step="Variations", text="Headline, subline, button and notification text",
                  info="Usually several versions per offer type, with the headline, button and notification text together. The content manager reviews them before they go live."),
             dict(step="Copy", text="One click to use it",
                  info="One click copies a full version, ready to paste. Earlier results stay on the page during the session."),
         ]),
    dict(name="Animation library",
         row=("Animation library", "Web library with GIFs"),
         short="Finds the game’s animations and effects and publishes them as a web library with GIF previews.",
         problem="Nobody could easily answer “do we already have an animation for that?” "
                 "Animations were buried in the Unity project, so designers and product managers "
                 "had to ask a developer or an animator, and sometimes the same thing was built "
                 "twice.",
         changed="Anyone on the team can search, filter and watch the animations in a browser, "
                 "without opening Unity.",
         built="A Unity tool that finds the game’s animations and particle effects, groups "
               "duplicates, and publishes them as a web library with GIF previews. Built with "
               "Cursor.",
         graph=True,
         flow=[
             dict(step="Scan", text="Finds animations and effects",
                  info="One click in Unity finds the animation clips in the project. Particle effects are scanned by folder."),
             dict(step="Group", text="Puts duplicates together",
                  info="Duplicates and near-duplicates are grouped, so each animation is described only once."),
             dict(step="Tag", text="Adds category and purpose",
                  info="The tool suggests a category from the name. An animator confirms it and adds details, such as what the animation is for."),
             dict(step="Capture", text="Records a GIF preview",
                  info="The tool plays each prefab and records a GIF. It can also capture how it looks while the game is running."),
             dict(step="Library", text="Published as a web page",
                  info="A web page with categories, search and filters. Each card shows the animation playing."),
         ]),
    dict(name="Validator",
         row=("Validator", "Unity checks and renaming"),
         short="Finds broken animations, renames files in bulk and packs scenes for handover in Unity.",
         problem="Animators often built their work with pieces from unfinished versions of the "
                 "game. When it was time to add it to the main version, those pieces were missing, "
                 "so the integrators had to do the work again. Broken animations and unclear file "
                 "names made it even slower.",
         changed="Animators hand over complete scenes, and integrators can add them to the main "
                 "version without rebuilding them.",
         built="A Unity tool with three functions: it finds broken animations, renames files in "
               "bulk, and packs the pieces a scene borrowed into its own folder, so it’s ready to "
               "hand over.",
         graph=True,
         flow=[
             dict(step="Start", text="Pick what to work on", next=["Check", "Rename", "Pack"],
                  info="Pick a scene, a folder or a single file."),
             dict(step="Check", text="Finds broken animations", next=["Report"],
                  info="Looks for broken clips, missing references and animations that point to objects that no longer exist."),
             dict(step="Rename", text="Renames files in bulk", next=["Preview"],
                  info="Adds a prefix or suffix, such as a ticket number, to one file or a whole folder. Links keep working."),
             dict(step="Pack", text="Collects borrowed pieces", next=["Preview"],
                  info="Copies the pieces a scene borrowed from elsewhere into its own folder and links the scene to the copies. Shared files stay where they are, and the scene’s settings stay the same."),
             dict(step="Report", text="Lists every problem", next=[],
                  info="Problems are listed by severity. Clicking one highlights the object in Unity."),
             dict(step="Preview", text="Review before changing", next=[],
                  info="Shows the full list before anything changes. Each change is recorded and can be undone."),
         ]),
    dict(name="Image-to-3D workflow",
         row=("Image-to-3D", "ComfyUI + Blender"),
         short="Proof of concept: a ComfyUI and Blender workflow for 3D assets.",
         problem="Building a 3D model from scratch took a modeler a lot of time, first for the "
                 "shape and then for the textures.",
         changed="In our tests, the whole process was much shorter, even with the 3D artist’s "
                 "work included.",
         built="Designed and built an image-to-3D workflow (proof of concept) in ComfyUI and "
               "Blender. An open-weight AI model turns an image into a textured 3D model. A 3D "
               "artist then followed my Blender process to rebuild it as a lighter model and "
               "transfer the textures, so it can run on mobile.",
         graph=True,
         flow=[
             dict(step="Image", text="One picture to start",
                  info="One picture of the character or object is enough to start."),
             dict(step="Prepare", text="Clean up the picture",
                  info="The subject is separated from its background, placed on a plain one, and the lighting is evened out."),
             dict(step="Hunyuan3D", text="Creates the 3D model", ai=True,
                  info="An open-weight AI model, running in ComfyUI, creates the 3D shape and its textures."),
             dict(step="Clean", text="Simplify and export",
                  info="The model is cleaned, its polygon count is reduced, and it is exported as a GLB file."),
             dict(step="Blender", text="3D artist follows my process",
                  info="A 3D artist rebuilds the shape with fewer, cleaner polygons and projects the textures onto it."),
             dict(step="Asset", text="Prepared for mobile",
                  info="A lighter model, prepared for mobile."),
         ]),
]


GRAPH_TITLE = "Under the hood"   # the headline above every node graph


def slug(t):
    return re.sub(r"[^a-z0-9]+", "-", t["name"].lower())


def build_node(uid, i, s, cls="", attrs="", leads=""):
    return f"""            <li class="node{" node--ai" if s.get("ai") else ""}{cls}"{attrs}>
              <div class="node__card"><strong class="node__head">{s["step"]}</strong> <span class="node__text">{s["text"]}</span>{leads}<i class="node__pin" aria-hidden="true"></i></div>
              <button class="node__info" type="button" aria-label="More about {s["step"]}" aria-expanded="false" aria-controls="{uid}-{i}" aria-describedby="{uid}-{i}"><span aria-hidden="true">i</span></button>
              <p class="node__tip" id="{uid}-{i}">{s["info"]}</p>
            </li>"""


def build_branches(t, uid):
    """First step, then one group per branch, named for screen readers. A step shared by two
    branches is repeated in the list; the desktop graph shows it once (node--again)."""
    steps = {s["step"]: s for s in t["flow"]}
    first = t["flow"][0]
    chains = []
    for name in first["next"]:
        chain = [name]
        while steps[chain[-1]]["next"]:
            (after,) = steps[chain[-1]]["next"]     # a branch may not split again
            assert after not in chain, "loop in " + t["name"]
            chain.append(after)
        chains.append(chain)
    # column = place in the branch, row = its branch, or the middle of several
    rows = {n: [r for r, c in enumerate(chains) if n in c] for n in steps if n != first["step"]}
    assert all(rows.values()), "unreachable step in " + t["name"]
    spot = {n: (max(c.index(n) + 1 for c in chains if n in c), sum(r) / len(r)) for n, r in rows.items()}
    spot[first["step"]] = (0, (len(chains) - 1) / 2)
    done, count = set(), 0

    def node(name):
        nonlocal count
        count += 1
        s = steps[name]
        leads = f' <span class="node__leads">Leads to: {", ".join(s["next"])}</span>' if s["next"] else ""
        if name in done:
            return build_node(uid, count, s, " node--again", "", leads)
        done.add(name)
        attrs = (f' data-step="{name}" data-next="{"|".join(s["next"])}"'
                 f' data-col="{spot[name][0]}" data-row="{spot[name][1]:g}"')
        return build_node(uid, count, s, "", attrs, leads)

    out = [node(first["step"])]
    for i, chain in enumerate(chains, 1):
        inner = "\n".join(node(n) for n in chain)
        out.append(f"""            <li class="branch">
            <ol class="branch__nodes" role="list" aria-label="Option {i} of {len(chains)}: {", then ".join(chain)}">
{inner}
            </ol>
            </li>""")
    return "\n".join(out)


def build_graph(t):
    """The steps as an ordered list; graph.js turns it into a node graph."""
    uid = slug(t)
    if "next" in t["flow"][0]:
        nodes = build_branches(t, uid)
    else:
        nodes = "\n".join(build_node(uid, i, s) for i, s in enumerate(t["flow"], 1))
    return f"""
        <div class="graph">
          <div class="graph__bar">
            <h3 class="graph__title" id="{uid}-graph">{GRAPH_TITLE}</h3>
            <p class="graph__hint">Drag the nodes</p>
            <button class="graph__reset" type="button">Reset</button>
          </div>
          <div class="graph__panel">
            <svg class="graph__wires" aria-hidden="true" focusable="false"></svg>
            <ol class="graph__nodes" role="list" aria-labelledby="{uid} {uid}-graph">
{nodes}
            </ol>
          </div>
        </div>"""


def build_flow(t):
    if not t.get("flow"):
        return ""
    if t.get("graph"):
        return build_graph(t)
    steps = "\n".join(
        f'          <li class="flow__step{" flow__step--ai" if s.get("ai") else ""}">'
        f'<strong>{s["step"]}</strong> <span>{s["text"]}</span></li>' for s in t["flow"])
    return f"""
        <ol class="flow" role="list" aria-label="How the {t["name"]} works, step by step">
{steps}
        </ol>"""


def build_tools():
    items = []
    for t in TOOLS:
        kind = "graph" if t.get("graph") else "flow" if t.get("flow") else "plain"
        parts = "\n".join(
            f"        <dt>{label}</dt>\n        <dd>{t[key]}</dd>"
            for label, key in (("Problem", "problem"), ("What I built", "built"), ("What changed", "changed"))
            if t[key])
        items.append(f"""      <li class="tool tool--{kind}">
        <div class="tool__text">
        <h2 class="tool__name" id="{slug(t)}">{t["name"]}</h2>
        <dl class="tool__parts">
{parts}
        </dl>
        </div>{build_flow(t)}
      </li>""")
    body = f"""<main class="page">
  <div class="page__wash" style="--bg:url('assets/pages/pages-bg.jpg');--bg-m:url('assets/m/pages-bg.jpg')"></div>
  <div class="page__body">
    <h1 class="page__title">AI-FIRST TOOLS</h1>
    <p class="tools__lead">Built at Playtika.</p>
    <ul class="tools">
{chr(10).join(items)}
    </ul>
    <a class="back back--gallery" href="index.html">Back</a>
  </div>
</main>
<script src="graph.js?v={ASSET_VER}" defer></script>"""
    return shell("AI-First Tools | David Bin", body,
                 "Unity tools and AI workflows built by David Bin, AI-First Senior Technical Artist.")


PROJECTS = [
    dict(
        file="showreel.html",
        template="reel",                       # full-bleed page background
        title="Motion &amp; 3D Reel | David Bin",
        h1="MOTION &amp; 3D REEL",
        lead="",
        credits="",
        vimeo="479598104",
        poster="assets/poster-showreel.jpg",
        bg="assets/bg-showreel.jpg",
        desc="Motion and 3D reel by David Bin.",
    ),
    dict(
        file="walmart-ar.html",
        template="hero",                       # 489px hero, then a black page
        title="Walmart AR | David Bin",
        h1="Walmart Sam's Club AR",
        lead="An app for kids to take photos and experience Augmented 3d animations.",
        credits="Technical Artist | Texture baking | Animations | Optimization",
        local="assets/walmart-ar.mp4",
        poster="assets/walmart-poster.jpg",
        bg="assets/bg-walmart.jpg",
        desc="Walmart Sam's Club AR — an app for kids to take photos and experience augmented 3D animations.",
    ),
    dict(
        file="aps-support.html",
        template="hero",
        title="Amdocs APS Support Community | David Bin",
        h1="Amdocs APS Support Community",
        lead="A short teaser for Amdocs APS Support community. it enables Amdocs "
             "customers to interact and stay in touch with Amdocs product experts "
             "and other customers, share their personal technical experiences and "
             "find fast and creative solutions for their product queries.",
        credits="Art Direction | Animation | Rendering | Compositing",
        vimeo="28478897",
        poster="assets/poster-aps.jpg",
        gallery=["assets/pages/apsg1.jpg", "assets/pages/apsg2.jpg",
                 "assets/pages/apsg3.jpg"],
        bg="assets/bg-aps.jpg",
        desc="Amdocs APS Support Community — promotion teaser.",
    ),
    dict(
        file="architecture.html",
        template="hero",
        title="Architecture | David Bin",
        h1="Architecture Projects",
        lead="Some of my Architecture 3D design frames and real estate marketing videos.",
        credits="Art Direction | Compositing | Animation | Rendering",
        vimeo="479600777",
        poster="assets/poster-architecture.jpg",
        gallery=[f"assets/pages/arch{i}.jpg" for i in range(1, 7)],
        bg="assets/bg-architecture.jpg",
        desc="Architecture visualization design.",
    ),
    dict(
        file="cloud-services.html",
        template="hero",
        title="Amdocs Cloud Services | David Bin",
        h1="Amdocs Cloud Services",
        lead="A short teaser for Amdocs Cloud Services. The system provides a "
             "pragmatic and reliable roadmap, backed by expert professional "
             "services, to evolve mission-critical BSS, OSS and network "
             "solutions to the cloud.",
        credits="Art Direction | Animation | Rendering | Compositing",
        vimeo="41475388",
        poster="assets/poster-cloud.jpg",
        gallery=["assets/pages/clg1.jpg", "assets/pages/clg2.jpg",
                 "assets/pages/clg3.jpg"],
        bg="assets/bg-cloud.jpg",
        desc="A short teaser for Amdocs Cloud Services, made for MWC.",
    ),
]


def _dims(path):
    """Intrinsic size, so lazy images reserve space instead of collapsing to
    zero height (which stops them ever entering the viewport to load).
    Reads the JPEG header directly, so the build needs only the stdlib."""
    data = pathlib.Path(path).read_bytes()
    i = 2
    while i + 9 < len(data):
        if data[i] != 0xFF:
            i += 1
            continue
        marker = data[i + 1]
        if marker in (0xD8, 0x01) or 0xD0 <= marker <= 0xD7 or marker == 0xFF:
            i += 1 if marker == 0xFF else 2
            continue
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            h = int.from_bytes(data[i + 5:i + 7], "big")
            w = int.from_bytes(data[i + 7:i + 9], "big")
            return (str(w), str(h))
        i += 2 + int.from_bytes(data[i + 2:i + 4], "big")
    return ("", "")


def build_project(p):
    if "vimeo" in p:
        vid = p["vimeo"]
        # Facade: the poster loads instantly and the Vimeo iframe is only
        # inserted on click, so a blocked embed degrades to the link below.
        player = (
            f'    <button class="facade" type="button" data-vimeo="{vid}"\n'
            f'      style="background-image:url(\'{p["poster"]}\')"\n'
            f'      aria-label="Play {p["h1"]}">\n'
            f'      <span class="facade__play" aria-hidden="true"></span>\n'
            f'    </button>'
        )
    else:
        player = (
            f'    <video controls preload="metadata" playsinline poster="{p["poster"]}">\n'
            f'      <source src="{p["local"]}" type="video/mp4">\n'
            f'      Your browser does not support the video tag.\n'
            f'    </video>'
        )

    gallery = ""
    if p.get("gallery"):
        shots = "\n".join(
            f'      <li><img src="{src}" data-m="{src.replace("assets/pages/", "assets/m/")}"'
            f' width="{_dims(str(HERE / src))[0]}" height="{_dims(str(HERE / src))[1]}"'
            f' alt="" loading="lazy" decoding="async"></li>'
            for src in p["gallery"]
        )
        gallery = f"""
    <ul class="shots">
{shots}
    </ul>"""

    stage = f"""  <div class="stage">
    <div class="player">
{player}
    </div>{gallery}
    <a class="back" href="index.html">Back</a>
  </div>"""

    if p["template"] == "reel":
        body = f"""<main class="proj proj--reel">
  <div class="proj__wash" style="--bg:url('{p["bg"]}');--bg-m:url('{p["bg"].replace("assets/","assets/m/")}')"></div>
  <div class="stage">
    <h1 class="proj__big">{p["h1"]}</h1>
  </div>
{stage}
</main>"""
    else:
        lead = f'    <p class="proj__lead">{p["lead"]}</p>\n' if p["lead"] else ""
        credits = f'    <p class="proj__credits">{p["credits"]}</p>\n' if p["credits"] else ""
        body = f"""<main class="proj proj--hero">
  <div class="proj__banner" style="--bg:url('{p["bg"]}');--bg-m:url('{p["bg"].replace("assets/","assets/m/")}')"></div>
  <div class="stage">
    <h1 class="proj__title">{p["h1"]}</h1>
{lead}{credits}  </div>
{stage}
</main>"""

    return shell(p["title"], body, p["desc"])


(HERE / "index.html").write_text(build_index(), encoding="utf-8", newline="\n")
for p in PROJECTS:
    (HERE / p["file"]).write_text(build_project(p), encoding="utf-8", newline="\n")

if TOOLS_AI == "off":
    (HERE / "tools-ai.html").unlink(missing_ok=True)
else:
    (HERE / "tools-ai.html").write_text(build_tools(), encoding="utf-8", newline="\n")
print("built: index.html + " + ", ".join(p["file"] for p in PROJECTS))


# ---------------------------------------------------------------- gallery +
# text pages reached from the menu. All share one full-bleed background
# (projects_we_BG) with a 60px light title at x=86 / y=131, then a grid.

# A tile is (picture, name, video) plus an optional fourth value: one or two short lines
# under the name (what it is, what David did, tools). Left out, nothing is shown.
GALLERIES = [
    dict(
        file="post-production.html",
        title="POST-PRODUCTION | David Bin",
        h1="POST-PRODUCTION",
        desc="Post-production work by David Bin.",
        cols=3, tile=(403, 227), gap=(20, 90),
        # each tile opens its Vimeo video in a lightbox, as the original does
        items=[
            ("assets/pages/pp1.jpg", "Amdocs APS Community", "vm:28478897"),
            ("assets/pages/pp2.jpg", "Amdocs CES9 Launch", "vm:20839390"),
            ("assets/pages/pp3.jpg", "Amdocs Cloud Services", "vm:41475388"),
            ("assets/pages/pp4.jpg", "Amdocs Prepaid Solutions", "vm:41490826"),
            ("assets/pages/pp-png.jpg", "Hagag Salame", "vm:482241338"),
            ("assets/pages/pp5.jpg", "Lilien 8", "vm:479600777"),
            ("assets/pages/pp6.jpg", "Nature-Valley", "vm:76411105"),
            ("assets/pages/pp7.jpg", "Netivei Israel", "vm:182375656"),
            ("assets/pages/pp8.jpg", "Opel MOKKA", "vm:95156760"),
            ("assets/pages/pp9.jpg", "Pop Star", "vm:482240633"),
            ("assets/pages/pp10.jpg", "Reshet 13", "vm:479737472"),
        ],
    ),
    dict(
        file="unity.html",
        title="UNITY | David Bin",
        h1="UNITY",
        desc="Realtime work in Unity by David Bin.",
        cols=3, tile=(533, 300), gap=(20, 90),
        # every Unity tile opens a YouTube video
        items=[
            ("assets/pages/un1.jpg", "Reel AR", "yt:1E8qq7zrl3g",
             "An experiment: my showreel, shown with AR markers. Made in Unity."),
            ("assets/pages/un2.jpg", "Butterflies AR", "yt:hu5f1qUypMU",
             "Point-cloud AR with virtual butterflies. I made it all in Unity."),
            ("assets/pages/un3.jpg", "Drone AR flight", "yt:kCsdNVtXLe8",
             "Fly a virtual drone with <span class=\"nb\">on-screen</span> buttons. Point-cloud AR."),
            ("assets/pages/un4.jpg", "State machine", "yt:JzNqLDqmxFU",
             "A dog you control. I made the model, rig, animations and logic."),
            ("assets/pages/un5.jpg", "Walmart AR", "yt:jwTDw3qDkQ4",
             "Kids' AR app. I integrated the models and fitted them to the cart."),
            ("assets/pages/un6.jpg", "Game Platform", "yt:LI9PAQDbXns",
             "A 2D mobile platform game with touch controls. Built in Unity."),
        ],
    ),
    dict(
        file="unreal-for-vp.html",
        title="UNREAL FOR VP | David Bin",
        h1="VIRTUAL PRODUCTION",
        desc="Virtual production work in Unreal by David Bin.",
        cols=3, tile=(533, 300), gap=(20, 90),
        # two tiles hold YouTube videos; the rest enlarge their animation
        items=[
            ("assets/pages/vp1.mp4", "Dynamic Graphs Blueprint", "media",
             "Real-time 3D graphs for Israel's elections. All built in Unreal."),
            ("assets/pages/vp2.mp4", "Aximmetry + Unreal", "media",
             "Virtual studio for live TriCaster work. Built in Unreal + Aximmetry."),
            ("assets/pages/vp3.mp4", "Multi-camera output for virtual production", "media",
             "Split screens for live TV news, one Unreal camera per screen."),
            ("assets/pages/vp5.jpg", "Pilot ONE", "yt:wePkh3OXigs",
             "Sports TV show pilot, with a Blueprint that swaps 3D logos."),
            ("assets/pages/vp4.mp4", "Shooting day", "media",
             "Commercial shot on green screen, with Unreal and Aximmetry."),
            ("assets/pages/vp6.jpg", "Amdocs session CEO", "yt:3mklm2gUIHE",
             "Internal marketing videos. I did the Unreal and Aximmetry work."),
        ],
    ),
]



def build_gallery(g):
    tiles = []
    for src, caption, kind, *text in g["items"]:
        if src.endswith(".mp4"):
            media = (f'<video src="{src}" autoplay loop muted playsinline '
                     f'preload="metadata"></video>')
        else:
            media = f'<img src="{src}" alt="{caption}" loading="lazy">'
        if kind:
            if kind.startswith("vm:"):
                attr = f'data-vimeo="{kind[3:]}"'
                play = '<span class="tile__play" aria-hidden="true"></span>'
            elif kind.startswith("yt:"):
                attr = f'data-youtube="{kind[3:]}"'
                play = '<span class="tile__play" aria-hidden="true"></span>'
            else:
                attr = f'data-media="{src}"'
                play = ''
            media = (f'<button class="tile__open" type="button" {attr}\n'
                     f'          aria-label="Play {caption}">{media}{play}</button>')
        tiles.append(
            f'      <li class="tile">\n'
            f'        {media}\n'
            f'        <p class="tile__cap{" tile__cap--bold" if text and text[0] else ""}">{caption}</p>\n'
            + (f'        <p class="tile__text">{text[0]}</p>\n' if text and text[0] else "")
            + '      </li>'
        )
    w, h = g["tile"]
    cg, rg = g["gap"]
    body = f"""<main class="page">
  <div class="page__wash" style="--bg:url('assets/pages/pages-bg.jpg');--bg-m:url('assets/m/pages-bg.jpg')"></div>
  <div class="page__body">
    <h1 class="page__title">{g["h1"]}</h1>
    <ul class="grid" style="--tile-w:{w}px;--tile-h:{h}px;--col-gap:{cg}px;--row-gap:{rg}px;--cols:{g["cols"]}">
{chr(10).join(tiles)}
    </ul>
    <a class="back back--gallery" href="index.html">Back</a>
  </div>
  <div class="lightbox" id="lightbox" aria-hidden="true">
    <button class="lightbox__close" type="button" aria-label="Close video">
      <svg viewBox="0 0 31 31" aria-hidden="true"><path d="M2 2 L29 29 M29 2 L2 29" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>
    </button>
    <div class="lightbox__frame"></div>
  </div>
</main>"""
    return shell(g["title"], body, g["desc"])


ABOUT = """<main class="about-page">
  <div class="about-page__portrait" style="--bg:url('assets/pages/about.jpg?v={ASSET_VER}');--bg-m:url('assets/m/about.jpg?v={ASSET_VER}')"></div>
  <div class="about-page__body">
    <h1 class="page__title">ABOUT ME</h1>
    <p class="about-page__text">Hi, I'm David, a Technical Artist who builds tools and AI workflows for artists, animators and content teams. I work hands-on with Unity and Unreal across mobile games, virtual production, AR and architectural visualization, with a background in 3D, animation and motion design.</p>
    <a class="about-page__cv"
       href="assets/pages/David_Bin_CV.pdf?v={ASSET_VER}"
       download="David_Bin_CV.pdf">Download CV</a>
  </div>
</main>"""

# The private work itself is on a separate, password-protected site.
MOBILE_GAMES = """<main class="page">
  <div class="page__wash" style="--bg:url('assets/pages/pages-bg.jpg');--bg-m:url('assets/m/pages-bg.jpg')"></div>
  <div class="page__body">
    <h1 class="page__title">MOBILE GAMES</h1>
    <p class="private__text">This work is private. Access is available on request.</p>
    <div class="private__links">
      <a class="btn btn--solid" href="contact.html">Request access</a>
      <a class="private__login" href="https://davidbin-private.pages.dev">I have access: log in</a>
    </div>
  </div>
</main>"""

CONTACT = """<main class="contact-page">
  <video class="contact-page__bg" src="assets/pages/contact-bg.mp4?v={ASSET_VER}"
         poster="assets/pages/contact-poster.jpg?v={ASSET_VER}"
         autoplay loop muted playsinline preload="metadata"></video>
  <div class="contact-page__body">
    <h1 class="page__title">HI THERE</h1>
    <p class="contact__thanks" id="thanks" hidden>Thanks for submitting!</p>
    <form class="contact" action="https://formsubmit.co/Dudybin@gmail.com" method="POST">
      <input type="hidden" name="_captcha" value="false">
      <input type="hidden" name="_template" value="table">
      <input type="hidden" name="_subject" value="New message from davidbin portfolio">
      <input type="hidden" name="_next" value="https://dudybin.github.io/davidbin-portfolio/contact.html?sent=1">
      <input type="text" name="_honey" style="display:none" tabindex="-1" autocomplete="off">
      <label class="contact__label" for="c-name">Your Name</label>
      <input id="c-name" type="text" name="name" autocomplete="name">
      <label class="contact__label" for="c-mail">Your Mail</label>
      <input id="c-mail" type="email" name="email" autocomplete="email" required>
      <textarea name="message" rows="6" placeholder="Message" aria-label="Message"></textarea>
      <button type="submit">Send</button>
    </form>
  </div>
</main>"""

for g in GALLERIES:
    (HERE / g["file"]).write_text(build_gallery(g), encoding="utf-8", newline="\n")
(HERE / "about.html").write_text(shell("ABOUT | David Bin", ABOUT.replace("{ASSET_VER}", ASSET_VER), "David Bin, a Technical Artist who builds tools and AI workflows for artists, animators and content teams."), encoding="utf-8", newline="\n")
(HERE / "contact.html").write_text(shell("CONTACT | David Bin", CONTACT.replace("{ASSET_VER}", ASSET_VER), "Get in touch with David Bin."), encoding="utf-8", newline="\n")
(HERE / "mobile-games.html").write_text(shell("MOBILE GAMES | David Bin", MOBILE_GAMES, "Mobile games work by David Bin. This work is private. Access is available on request."), encoding="utf-8", newline="\n")
print("built: " + ", ".join([g["file"] for g in GALLERIES] + ["about.html", "contact.html", "mobile-games.html"]))

# the full scene's page exists only while the opening uses the scene
if HERO == "scene":
    (HERE / "scene.html").write_text(SCENE_PAGE, encoding="utf-8", newline="\n")
else:
    (HERE / "scene.html").unlink(missing_ok=True)
