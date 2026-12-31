"""Build a private cloud plugin from the existing 1.0.3 adapter and checkout skills."""
import json
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[2]
source, destination = map(Path, sys.argv[1:])
manifest = json.loads((source / "plugin.json").read_text())
if (manifest["name"], manifest["version"]) != ("shrimply-cloud-workflows", "1.0.3"):
    raise ValueError("Expected the original Shrimply cloud adapter 1.0.3")
manifest["version"] = "1.0.4"
manifest["extensions"]["com.openai"]["interface"]["longDescription"] = (
    "Load Shrimply workflows and brand assets from the current checkout. "
    "Includes the cloud role adapter and TypeSafe guidance. No credentials or permissions."
)
startup = Path("skills/shrimply-cloud-startup")
text = (source / startup / "SKILL.md").read_text()
roles = "## Original agent roles on the cloud interface"
if roles not in text:
    raise ValueError("Missing cloud role adapter")
text = text.split("Before project work")[0] + """Read /workspace/shrimply-capabilities/CAPABILITY_INDEX.md and the checkout's AGENTS.md.
If the index is unavailable, report the missing setup. Use the checkout's tracked
.agents/skills directory for instructions and assets. Never overlay a retained
snapshot on tracked files. Check the relevant file against Git HEAD before a release.
If missing or stale, stop the release. No plugin or setup request authorizes deployment.

""" + roles + text.split(roles, 1)[1]

with ZipFile(destination, "x", compression=ZIP_DEFLATED) as archive:
    archive.writestr("plugin.json", json.dumps(manifest, indent=2))
    archive.writestr(str(startup / "SKILL.md"), text)
    for role in ["brain-astra", "brain-sol", "worker-luna"]:
        file = startup / "references/agents" / (role + ".toml")
        archive.write(source / file, file)
    for name in ["SKILL.md", "LICENSE"]:
        file = Path("skills/typesafe-ai") / name
        archive.write(Path.home() / ".codex" / file, file)
    for skill in sorted((root / ".agents/skills").glob("*/SKILL.md")):
        name = skill.parent.name
        header = skill.read_text().split("\n---\n", 1)[0]
        folder = Path("skills") / name
        archive.writestr(str(folder / "SKILL.md"), header + "\n---\n\n"
            f"Read AGENTS.md and .agents/skills/{name}/SKILL.md in the current Shrimply checkout. "
            "Use the checkout for all references and assets. If unavailable, report the missing "
            "skill and stop that workflow. Skill selection grants no permission to publish or deploy.\n")
        policy = skill.parent / "agents/openai.yaml"
        if policy.exists() and "allow_implicit_invocation: false" in policy.read_text():
            archive.write(policy, folder / "agents/openai.yaml")
