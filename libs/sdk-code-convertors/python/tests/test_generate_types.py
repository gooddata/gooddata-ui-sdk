# (C) 2026 GoodData Corporation

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path
from types import ModuleType

GENERATOR_PATH = (
    Path(__file__).resolve().parent.parent / "scripts" / "generate_types.py"
)


def _load_generator() -> ModuleType:
    spec = importlib.util.spec_from_file_location("generate_types", GENERATOR_PATH)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    # Its dataclasses look their module up by name while the module runs.
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


generate_types = _load_generator()


def test_drops_an_else_branch_that_carries_keys_beside_its_not():
    union = {
        "type": "object",
        "required": ["using"],
        "oneOf": [
            {
                "if": {"properties": {"type": {"const": "metric"}}},
                "properties": {
                    "type": {"const": "metric"},
                    "using": {"type": "string"},
                },
                "additionalProperties": False,
            },
            {
                "if": {"properties": {"type": {"const": "metric"}}},
                "not": {},
                "properties": {"type": {"type": "string"}, "using": {"type": "string"}},
            },
        ],
    }

    resolved = generate_types.resolve_conditional_branches(union)

    assert resolved == {
        "oneOf": [
            {
                "properties": {
                    "type": {"const": "metric"},
                    "using": {"type": "string"},
                },
                "additionalProperties": False,
                "required": ["using"],
                "type": "object",
            }
        ]
    }


def test_visualisation_type_lists_every_chart_type_of_the_union():
    source = (
        "class Visualisation1(TypedDict):\n"
        "    type: Literal['table']\n"
        "    id: Identifier\n"
        "\n\n"
        "Visualisation2 = TypedDict(\n"
        "    'Visualisation2',\n"
        "    {\n"
        "        'type': Literal['bar_chart'],\n"
        "        'id': Identifier,\n"
        "    },\n"
        ")\n"
        "\n\n"
        "Visualisation: TypeAlias = (\n"
        "    Visualisation1\n"
        "    | Visualisation2\n"
        ")\n"
    )

    result = generate_types.add_visualisation_type_alias(source)

    assert "VisualisationType: TypeAlias = Literal['table', 'bar_chart']\n" in result


def test_visualisation_type_matches_the_typescript_list():
    from typing import get_args

    from gooddata_code_convertors import VisualisationType

    import re

    conts = (Path(__file__).resolve().parents[2] / "src" / "conts.ts").read_text()
    array = re.search(r"export const VisualisationsTypes = \[(.*?)\];", conts, re.DOTALL)
    assert array, "VisualisationsTypes not found in src/conts.ts"
    ts_types = re.findall(r'"(\w+)"', array.group(1))

    assert set(get_args(VisualisationType)) == set(ts_types)
    assert len(ts_types) == len(set(ts_types))
