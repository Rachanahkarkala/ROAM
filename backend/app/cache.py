"""Tiny cache/rate-limit store: Redis when REDIS_URL is set, otherwise per-process memory."""
import json, time
from .config import settings

class Store:
    def __init__(self):
        self._mem: dict[str, tuple[float, str]] = {}
        self._redis = None
        if settings().redis_url:
            import redis
            self._redis = redis.from_url(settings().redis_url, decode_responses=True)

    def get(self, key):
        if self._redis:
            v = self._redis.get(key)
            return json.loads(v) if v else None
        hit = self._mem.get(key)
        return json.loads(hit[1]) if hit and hit[0] > time.time() else None

    def set(self, key, value, ttl: int):
        if self._redis:
            self._redis.setex(key, ttl, json.dumps(value))
        else:
            if len(self._mem) > 5000:
                self._mem.clear()
            self._mem[key] = (time.time() + ttl, json.dumps(value))

    def hit(self, key, window: int) -> int:
        if self._redis:
            n = self._redis.incr(key)
            if n == 1:
                self._redis.expire(key, window)
            return n
        exp, n = self._mem.get(key, (0, "0"))
        if exp <= time.time():
            exp, n = time.time() + window, "0"
        self._mem[key] = (exp, str(int(n) + 1))
        return int(n) + 1

    def clear(self):
        self._mem.clear()

store = Store()
