"""从无关工作目录调用 Skill，验证路径及解释器选择的真实行为。"""

import json
import os
from pathlib import Path
import shutil
import shlex
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / 'harness/model-ops/scripts'


class SkillExecutionPathTests(unittest.TestCase):
    def test_ob_collect_dependency_resolves_to_existing_model_ops(self):
        collector = ROOT / 'plugins/obsidian-tools/ob-collect'
        deps = json.loads((collector / 'skill-deps.json').read_text())['dependencies']
        target = (collector / deps['model-ops']['localPath']).resolve()
        self.assertEqual(target, SCRIPTS.parent)
        self.assertTrue((target / 'SKILL.md').is_file())

    def test_ob_collect_documented_asr_command_parses_at_new_entry(self):
        guide = (ROOT / 'plugins/obsidian-tools/ob-collect/references/source-workflows.md').read_text()
        line = next(line for line in guide.splitlines() if '{MODEL_OPS_DIR}/scripts/run.sh' in line)
        command = line.split('`')[1].replace('{MODEL_OPS_DIR}', str(SCRIPTS.parent))
        env = {**os.environ, 'MODEL_OPS_PYTHON': sys.executable}
        result = subprocess.run([*shlex.split(command), '--dry-run'], env=env, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        plan = json.loads(result.stdout)
        self.assertEqual(plan['format'], 'srt')
        self.assertEqual(plan['model'], 'large-v3-turbo')

    def test_audio_launcher_works_from_another_directory_with_spaces(self):
        with tempfile.TemporaryDirectory(prefix='audio runtime ') as temporary:
            root = Path(temporary)
            scripts = root / 'skill with spaces/scripts'
            shutil.copytree(SCRIPTS, scripts, ignore=shutil.ignore_patterns('__pycache__'))
            work = root / 'unrelated cwd'
            work.mkdir()
            env = {**os.environ, 'MODEL_OPS_PYTHON': sys.executable, 'HOME': str(root)}
            result = subprocess.run(['bash', str(scripts / 'run.sh'), 'whisper', '--list-models'],
                                    cwd=work, env=env, capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            catalog = json.loads(result.stdout)
            self.assertEqual(catalog['implementation'], 'MLX-Whisper')
            self.assertIn('large-v3', [m['model'] for m in catalog['models']])

    def test_explicit_invalid_interpreter_fails_without_silent_fallback(self):
        env = {**os.environ, 'MODEL_OPS_PYTHON': '/missing/audio-python'}
        result = subprocess.run(['bash', str(SCRIPTS / 'run.sh'), 'whisper', '--list-models'],
                                env=env, capture_output=True, text=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(result.stdout, '')

    def test_launcher_preserves_standard_input(self):
        with tempfile.TemporaryDirectory() as temporary:
            executable = Path(temporary) / 'fixture-python'
            executable.write_text('#!' + sys.executable + '\nimport sys\nprint(sys.stdin.read(), end="")\n')
            executable.chmod(0o700)
            env = {**os.environ, 'MODEL_OPS_PYTHON': str(executable)}
            result = subprocess.run(['bash', str(SCRIPTS / 'run.sh'), 'whisper', '--help'],
                                    input='stdin remains available\n', env=env,
                                    capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(result.stdout, 'stdin remains available\n')


if __name__ == '__main__':
    unittest.main()
