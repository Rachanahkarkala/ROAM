"""ROAM Concierge: message -> Command (LLM or rules) -> planner tools -> updated itinerary."""
import re
from .llm import Command, get_provider
from .planner import INTERESTS, PlanError, TripParams, generate

ALIASES = {"nyc": "new-york", "new york city": "new-york", "new york": "new-york", "niagara falls": "buffalo", "niagara": "buffalo",
           "washington dc": "washington-dc", "washington d.c": "washington-dc", "dc": "washington-dc", "la": "los-angeles",
           "vegas": "las-vegas", "san fran": "san-francisco", "grand canyon": "flagstaff", "yosemite": "fresno",
           "yellowstone": "jackson-wy", "smoky mountains": "knoxville", "nola": "new-orleans", "hawaii": "honolulu", "alaska": "anchorage"}
KEYWORDS = {"Historical sites": r"histor", "Food": r"\bfood|eat|culinar", "Architecture": r"architect", "Nightlife": r"night ?life|bars|clubs",
            "Nature": r"\bnature|scenery|outdoors", "National parks": r"national parks?", "Adventure": r"adventur|hik", "Beaches": r"beach",
            "Museums": r"museum", "Shopping": r"shopping", "Photography": r"photo", "Road trips": r"road ?trip",
            "Cultural experiences": r"cultur|music", "Entertainment": r"theme park|entertain|shows"}

def city_names(cat: dict) -> dict[str, str]:
    names = {c["name"].lower(): s for s, c in cat["cities"].items()}
    names |= {c["name"].split(" &")[0].split(",")[0].lower(): s for s, c in cat["cities"].items() if not c["name"].startswith(("Washington", "Portland, M"))}
    names |= {s.replace("-", " "): s for s in cat["cities"] if len(s) > 4}
    return names | {k: v for k, v in ALIASES.items() if v in cat["cities"]}

def parse_rules(message: str, cat: dict) -> Command:
    text = " " + message.lower() + " "
    cmd: dict = {"add_cities": [], "remove_cities": []}
    if m := re.search(r"(\d{1,2})[\s-]*(day|night)", text):
        cmd["days"] = max(1, min(30, int(m[1]) + (m[2] == "night")))
    elif m := re.search(r"(\d|one|two|three)[\s-]*week", text):
        cmd["days"] = min(30, 7 * {"one": 1, "two": 2, "three": 3}.get(m[1], int(m[1]) if m[1].isdigit() else 1))
    if m := re.search(r"\$\s?([\d,]+(?:\.\d+)?)\s?(k)?", text):
        v = float(m[1].replace(",", "")) * (1000 if m[2] else 1)
        if v > 0:
            cmd["budget_usd"] = v
    if m := re.search(r"(\d{1,2})\s+(adults|people|travell?ers)", text):
        cmd["adults"] = max(1, min(12, int(m[1])))
    elif re.search(r"\bsolo\b|by myself", text):
        cmd["adults"] = 1

    # City mentions, longest name first so "new york city" wins over "york".
    found: list[tuple[int, str]] = []
    scan = text
    for name, slug in sorted(city_names(cat).items(), key=lambda kv: -len(kv[0])):
        for m in re.finditer(rf"(?<![a-z]){re.escape(name)}(?![a-z])", scan):
            found.append((m.start(), slug))
            scan = scan[: m.start()] + "#" * len(name) + scan[m.end():]
    verbs = [(m.start(), m[0]) for m in re.finditer(r"remove|drop|skip|without|instead of|add|include|swap|replace|visit|explore|start(?:ing)? (?:in|from)|fly into", text)]
    for pos, slug in sorted(found):
        verb = next((v for i, v in reversed(verbs) if i < pos), "")
        if verb in ("remove", "drop", "skip", "without", "instead of", "swap", "replace"):
            # "replace Boston with Chicago": the name after "with" is an addition
            between = text[max(i for i, v in verbs if i < pos): pos]
            (cmd["add_cities"] if re.search(r"\b(with|for)\b", between) else cmd["remove_cities"]).append(slug)
        elif verb.startswith(("start", "fly")):
            cmd["start"] = slug
            cmd["add_cities"].append(slug)
        else:
            cmd["add_cities"].append(slug)
    cmd["interests"] = [i for i, rx in KEYWORDS.items() if re.search(rx, text)]
    if re.search(r"(reduce|lower|cut|less|cheaper).{0,30}(hotel|accommodation|lodging)", text) and re.search(r"experience|activit|fun|food", text):
        cmd["priority"] = "experiences"
        cmd["interests"] = []
    elif re.search(r"cheaper|save money|on a budget|backpack", text):
        cmd["budget_tier"] = "budget"
    elif re.search(r"luxur", text):
        cmd["budget_tier"] = "luxury"
    for word, style in (("relax", "relaxed"), ("slower", "relaxed"), ("packed", "packed"), ("see more", "packed")):
        if word in text:
            cmd["style"] = style
    for rx, mode in ((r"\btrain|amtrak|rail", "train"), (r"\bdrive|rental car|road ?trip", "car"), (r"by bus", "bus"), (r"\bfly between|by plane", "flights")):
        if re.search(rx, text):
            cmd["transport"] = mode
    return Command(**cmd)

def parse(message: str, cat: dict) -> tuple[Command, str]:
    if provider := get_provider():
        cmd = provider.parse(message, list(cat["cities"]), list(INTERESTS))
        if cmd:
            cmd.add_cities = [c for c in cmd.add_cities if c in cat["cities"]]
            cmd.remove_cities = [c for c in cmd.remove_cities if c in cat["cities"]]
            cmd.interests = [i for i in cmd.interests if i in INTERESTS]
            cmd.start = cmd.start if cmd.start in cat["cities"] else None
            return cmd, "llm"
    return parse_rules(message, cat), "rules"

def respond(message: str, params: dict | None, had_trip: bool, cat: dict) -> dict:
    cmd, engine = parse(message, cat)
    state = dict(params or {})
    name = lambda s: cat["cities"][s]["name"]
    for key in ("days", "budget_usd", "adults", "start", "style", "transport", "priority", "budget_tier"):
        if (v := getattr(cmd, key)) is not None:
            state[key] = v
    must = list(state.get("must_include", []))
    excluded = list(state.get("exclude_cities", []))
    # Editing an existing trip keeps the cities it already had.
    for slug in cmd.add_cities:
        excluded = [x for x in excluded if x != slug]
        if slug not in must:
            must.append(slug)
    for slug in cmd.remove_cities:
        must = [x for x in must if x != slug]
        if slug not in excluded:
            excluded.append(slug)
    state["must_include"], state["exclude_cities"] = must, excluded
    state["interests"] = list(dict.fromkeys([*state.get("interests", []), *cmd.interests]))
    # "I have 14 days..." means a solo traveller unless they say otherwise; the reply states the assumption.
    assumed_solo = False
    if "adults" not in state and re.search(r"\bI\b|\bmy\b", message) and not re.search(r"\b(we|us|our|family|partner|wife|husband|friends?|kids?|children)\b", message, re.I):
        state["adults"], assumed_solo = 1, True
    if not state.get("start") and must:
        state["start"] = must[0]

    missing = []
    if not state.get("days"):
        missing.append("how many days you have")
    if not state.get("start") and not must:
        missing.append("which city you want to start from or visit")
    if missing:
        return {"reply": f"Happy to plan it. Tell me {' and '.join(missing)}.", "params": state, "itinerary": None, "engine": engine}
    try:
        trip = generate(TripParams(**state), cat)
    except (PlanError, ValueError) as e:
        return {"reply": f"I couldn't build that: {e}", "params": params or {}, "itinerary": None, "engine": engine}

    o, b = trip["overview"], trip["budget"]
    changes = []
    if cmd.remove_cities:
        changes.append("removed " + ", ".join(map(name, cmd.remove_cities)))
    if had_trip and cmd.add_cities:
        changes.append("added " + ", ".join(map(name, cmd.add_cities)))
    if cmd.priority == "experiences":
        changes.append("shifted money from lodging to experiences")
    lead = ("Updated: I " + " and ".join(changes) + ". ") if had_trip and changes else ("Updated your plan. " if had_trip else "")
    reply = (f"{lead}{o['days']} days through {', '.join(o['destinations'])}, about {o['distance_km']:,} km between bases, "
             f"estimated ${b['total']:,}{' against your $' + format(int(b['limit']), ',') + ' budget' if b['limit'] else ''}. "
             "I ordered the stops to cut backtracking and picked activities that match your interests.")
    if b["over_by"]:
        reply += f" It is still ${b['over_by']:,} over budget."
    if assumed_solo:
        reply += " I priced it for one traveller; tell me if more are coming."
    if not state.get("start_date"):
        reply += " Add travel dates in the planner so I can check seasons."
    return {"reply": reply, "params": trip["params"], "itinerary": trip, "engine": engine}
