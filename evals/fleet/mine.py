"""Opt-in, local-only error census. Emit counts, never prompts, arguments, paths or IDs."""
import argparse
import collections
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import sqlite3
import subprocess

HOME = Path.home()
CODEX = HOME / '.codex'


def connect(file):
    return sqlite3.connect(file.as_uri() + '?mode=ro', uri=True)


def census(events, patterns):
    counts = collections.Counter()
    sessions = collections.defaultdict(set)
    for key, text in events:
        for label, pattern in patterns.items():
            if re.search(pattern, text, re.I):
                counts[label] += 1
                sessions[label].add(key)
    return {name: dict(events=counts[name], records=len(sessions[name])) for name in patterns}


def codex(before):
    state = connect(CODEX / 'state_5.sqlite')
    ids = {key for key, in state.execute("select id from threads where lower(cwd) like '%shrimply%' and created_at < ?", (before,))}
    state.close()
    history = connect(CODEX / 'thread_history_1.sqlite')
    query = """select thread_id, item_type, case item_type
           when 'commandExecution' then json_extract(item_json,'$.aggregatedOutput')
           else coalesce(json_extract(item_json,'$.error'), json_extract(item_json,'$.result.content')) end
           from thread_items where created_at_ms < ? and item_type in ('commandExecution','mcpToolCall')
           and (json_extract(item_json,'$.status')='failed' or json_extract(item_json,'$.result.isError')=1)"""
    events = [(key, kind, str(text)) for key, kind, text in history.execute(query, (before * 1000,)) if key in ids]
    history.close()
    commands = [(key, text) for key, kind, text in events if kind == 'commandExecution']
    tools = [(key, text) for key, kind, text in events if kind == 'mcpToolCall']
    return dict(threads=len(ids), failedCommands=len(commands), failedTools=len(tools),
                commands=census(commands, {
                    'glob': r'zsh:\d+: no matches found:',
                    'route': r'no matches found: web/src/app/resources/\[slug\]/page\.tsx',
                    'curl': 'command not found: curl',
                    'expo': r"Cannot find module './app\.json'|app\.json: No such file",
                    'python': 'No module named', 'pillow': "No module named 'PIL'",
                    'sharp': 'Could not load the "sharp" module using the darwin-arm64 runtime',
                    'video': r'Library not loaded: libavdevice\.dylib',
                    'scope': 'Explicit files must exactly match', 'stale': 'Release inputs or branch changed',
                }), tools=census(tools, {
                    'heading': 'Provide single-line headings', 'risk': 'Unallowed risk flag',
                    'selector': 'selector deadline', 'reset': 'Kernel state was reset',
                }))


def workers():
    runs = list((CODEX / 'hybrid/runs').glob('*.json'))
    repos, failures = {}, []
    for file in runs:
        record = json.loads(file.read_text())
        repos[file.stem] = 'shrimply' in str(record.get('repo_path')).lower()
        failures.append((file.stem, str(record.get('last_error'))))
    refs = subprocess.check_output(['git','for-each-ref','--format=%(refname:short)','refs/heads/hybrid-worker/'],
                                   cwd=Path(__file__).parent, text=True)
    branches = {ref.split('/')[-1] for ref in refs.splitlines()}
    patterns = {'steps': 'Invalid or duplicate step id at 0', 'command': 'Validation command is not allowlisted',
                'script': 'Validation must name an existing allowlisted package script'}
    result = dict(records=len(runs), fleet=census(failures, patterns),
                  projectBranches=census(((k,s) for k,s in failures if k in branches), patterns))
    return result, repos


def antigravity(repos):
    data = {}
    for name in ('antigravity', 'antigravity-cli'):
        files = list((HOME / '.gemini' / name / 'conversations').glob('*.db'))
        total, count, errors = 0, 0, []
        for file in files:
            db = connect(file)
            total += db.execute('select count(*) from steps').fetchone()[0]
            for raw, in db.execute('select error_details from steps where length(error_details)>0'):
                count += 1
                text = raw.decode(errors='ignore')
                linked = re.search(r'/hybrid/worktrees/[^/]+/([a-f0-9-]{36})', text)
                if 'shrimply' in text.lower() or (linked and repos.get(linked[1])):
                    errors.append((file.stem, text))
            db.close()
        data[name] = dict(conversations=len(files), steps=total, allErrors=count,
                          projectErrors=len(errors), projectConversations=len(set(k for k,_ in errors)),
                          matches=census(errors, {
                              'artifact': r'write_to_file.*artifact', 'missing': r'view_file.*no such file',
                              'directory': r'search directory.*does not exist', 'gitFile': r'\.git/.*not a directory',
                              'pondTest': r'shared/pondCalculations\.test\.ts',
                          }))
    return data


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--codex-before', help='Exclude later Codex events, in UTC (YYYY-MM-DDTHH:MM:SS)')
    args = parser.parse_args()
    before = datetime.strptime(args.codex_before, '%Y-%m-%dT%H:%M:%S').replace(tzinfo=timezone.utc) if args.codex_before else datetime.now(timezone.utc)
    hybrid, projects = workers()
    print(json.dumps(dict(codexBefore=before.isoformat(), codex=codex(before.timestamp()), hybrid=hybrid, **antigravity(projects)), indent=2))
