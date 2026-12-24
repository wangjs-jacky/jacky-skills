"""Pluggable per-platform read-only credential verifiers."""
import importlib.util
import re
from pathlib import Path

VERIFIERS_DIR = Path(__file__).resolve().parent


def available_verifiers():
    return sorted(
        path.stem
        for path in VERIFIERS_DIR.glob('*.py')
        if path.name != '__init__.py' and re.fullmatch(r'[a-z0-9][a-z0-9-]{0,62}', path.stem)
    )


def load_verifier(platform):
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,62}', platform):
        raise ValueError('platform must be a lowercase slug')
    module_path = (VERIFIERS_DIR / f'{platform}.py').resolve()
    if module_path.parent != VERIFIERS_DIR or not module_path.is_file():
        supported = ', '.join(available_verifiers()) or 'none'
        raise ValueError(f'no built-in read-only verifier for platform "{platform}" (available: {supported})')
    spec = importlib.util.spec_from_file_location(f'account_pool_verifier_{platform}', module_path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    if not hasattr(module, 'verify') or not callable(module.verify):
        raise RuntimeError(f'verifier module "{platform}" does not expose verify()')
    return module
