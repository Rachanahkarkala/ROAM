from io import BytesIO
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

def itinerary_pdf(doc: dict) -> bytes:
    buf, ss = BytesIO(), getSampleStyleSheet()
    P = lambda text, style="BodyText": Paragraph(escape(str(text)), ss[style])
    o, b = doc["overview"], doc["budget"]
    story = [P(doc["name"], "Title"), P(f"{o['days']} days · {', '.join(o['destinations'])} · {o['distance_km']:,} km · estimated ${b['total']:,}"), P(b["basis"], "Italic")]
    for d in doc["days"]:
        story.append(P(f"Day {d['number']} — {d['base']['name']}" + (f" ({d['date']})" if d["date"] else ""), "Heading2"))
        if t := d["travel"]:
            story.append(P(f"Travel: {t['from']} to {t['to']} by {t['mode']}, about {t['hours']} h, {t['km']} km (estimate)"))
        for a in d["activities"]:
            fee = "fee: verify" if a["fee_usd"] is None else ("free" if a["fee_usd"] == 0 else f"about ${a['fee_usd']:.0f}")
            story.append(P(f"{a['start']}–{a['end']}  {a['name']} ({fee})"))
        if d["free_time"]:
            story.append(P(d["free_time"]))
        story.append(P("Meals: " + "; ".join(f"{k}: {v['name'] or 'try ' + v['specialty']}" for k, v in d["meals"].items())))
        story.append(P(f"Stay: {d['hotel']['name'] or 'choose a ' + d['hotel']['category'] + ' stay'} · Day estimate ${d['costs']['total']:,}"))
    story += [Spacer(1, 14), P("Budget", "Heading2")]
    t = Table([[k.title(), f"${v:,}"] for k, v in b["breakdown"].items()] + [["Total", f"${b['total']:,}"]], colWidths=[220, 100])
    t.setStyle(TableStyle([("LINEBELOW", (0, 0), (-1, -1), 0.25, colors.grey), ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold")]))
    story.append(t)
    SimpleDocTemplate(buf, pagesize=A4, title=doc["name"]).build(story)
    return buf.getvalue()
