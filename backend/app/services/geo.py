from math import asin, cos, radians, sin, sqrt

ROAD_FACTOR = 1.25  # typical road distance vs straight line

def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    a = sin(radians(lat2 - lat1) / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(radians(lon2 - lon1) / 2) ** 2
    return 2 * 6371.0088 * asin(sqrt(min(1.0, a)))

def dist(a: dict, b: dict) -> float:
    return haversine_km(a["lat"], a["lon"], b["lat"], b["lon"])

def order_route(start: dict, stops: list[dict]) -> list[dict]:
    """Nearest-neighbour ordering followed by 2-opt improvement (open path from start)."""
    rest, path, cur = list(stops), [], start
    while rest:
        cur = min(rest, key=lambda s: dist(cur, s))
        rest.remove(cur)
        path.append(cur)
    def length(p):
        return sum(dist(a, b) for a, b in zip([start, *p], p))
    improved = True
    while improved:
        improved = False
        for i in range(len(path) - 1):
            for j in range(i + 1, len(path)):
                cand = path[:i] + path[i:j + 1][::-1] + path[j + 1:]
                if length(cand) + 1e-6 < length(path):
                    path, improved = cand, True
    return path

def great_circle(a: dict, b: dict, steps: int = 24) -> list[list[float]]:
    """Simple interpolated line with a slight arc, for drawing flight legs."""
    out = []
    bend = min(dist(a, b) / 800, 4)
    for i in range(steps + 1):
        t = i / steps
        out.append([a["lon"] + (b["lon"] - a["lon"]) * t, a["lat"] + (b["lat"] - a["lat"]) * t + bend * 4 * t * (1 - t)])
    return out
