"""MiniMax read-only credential verifier (one task-list request per selected region)."""
import json
import urllib.error
import urllib.request
from datetime import datetime, timezone

ENDPOINTS = {
    'global': 'https://api.minimax.io',
    'cn': 'https://api.minimaxi.com',
}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def _now():
    return datetime.now(timezone.utc).isoformat()


def verify(pool, entry=None, region='both', proxy=None, **_kwargs):
    if region not in ('global', 'cn', 'both'):
        raise ValueError('region must be global, cn, or both')
    platform, selected = pool.select('minimax', entry)
    key = pool.get_secret(platform, selected['id'])
    regions = list(ENDPOINTS) if region == 'both' else [region]
    results = []
    for name in regions:
        base = ENDPOINTS[name]
        handlers = [NoRedirect()]
        if proxy:
            handlers.append(urllib.request.ProxyHandler({'https': proxy}))
        opener = urllib.request.build_opener(*handlers)
        req = urllib.request.Request(
            base + '/v2/query/video_generation?page_num=1&page_size=1',
            headers={'Authorization': 'Bearer ' + key, 'Accept': 'application/json'},
        )
        status, body = None, {}
        try:
            with opener.open(req, timeout=20) as response:
                status = response.status
                body = json.loads(response.read(262144))
        except urllib.error.HTTPError as error:
            status = error.code
            try:
                body = json.loads(error.read(16384))
            except (ValueError, UnicodeError):
                body = {}
        except Exception as error:
            results.append({'region': name, 'authenticated': False, 'transport_error': type(error).__name__})
            continue
        authenticated = status == 200 and isinstance(body.get('items'), list) and not body.get('error')
        error_type = (body.get('error') or {}).get('type')
        results.append({'region': name, 'http_status': status, 'authenticated': authenticated, 'error_type': error_type})
    accepted = next((item['region'] for item in results if item['authenticated']), None)
    verification = {
        'checked_at': _now(),
        'scope': 'one read-only H3 task-list request per selected region',
        'generation_tested': False,
        'preferred_region': accepted,
        'preferred_endpoint': ENDPOINTS.get(accepted),
        'results': results,
    }
    pool.record_verification(platform, selected['id'], verification)
    return {'platform': platform, 'entry': selected['id'], **verification}
