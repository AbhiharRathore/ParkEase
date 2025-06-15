import json
from functools import cache

import redis
from flask import current_app


@cache
def _client(url):
    return redis.Redis.from_url(url, socket_timeout=0.3, socket_connect_timeout=0.3)


def _call(command, *args):
    """Run one Redis command, or return None when Redis is not set up or is down."""
    url = current_app.config["REDIS_URL"]
    if not url:
        return None
    try:
        return getattr(_client(url), command)(*args)
    except redis.RedisError:
        return None


def cache_get(key):
    value = _call("get", key)
    return json.loads(value) if value else None


def cache_set(key, value, seconds=60):
    _call("setex", key, seconds, json.dumps(value))


def clear_lots_cache():
    keys = _call("keys", "lots:*")
    if keys:
        _call("delete", *keys)
