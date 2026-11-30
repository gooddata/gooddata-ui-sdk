# (C) 2026 GoodData Corporation

"""Values a YAML 1.1 reader such as PyYAML makes of unquoted dates, and cloned files read with it.

Requires the WASM binary to be built first:
    cd sdk/libs/sdk-code-convertors && npm run build-wasm
"""

from datetime import date, datetime

import pytest
import yaml

from gooddata_code_convertors import (
    ConversionError,
    declarative_dashboard_to_yaml,
    declarative_parameter_to_yaml,
    declarative_visualisation_to_yaml,
    yaml_dashboard_to_declarative,
    yaml_parameter_to_declarative,
    yaml_publisher_document_to_declarative,
    yaml_publisher_document_to_declarative_v2,
    yaml_visualisation_to_declarative,
)


def report(start, end) -> dict:
    return {
        "id": "q1",
        "type": "report",
        "title": "Q1",
        "period": {"start": start, "end": end},
        "pages": [],
    }


def document(start, end) -> dict:
    return {
        "id": "monthly",
        "type": "document",
        "version": "2",
        "title": "Monthly",
        "period": {"from": start, "to": end},
        "content": {"pages": []},
    }


def test_v1_document_with_date_values_converts_as_with_strings():
    assert yaml_publisher_document_to_declarative(
        report(date(2026, 1, 1), date(2026, 3, 31))
    ) == yaml_publisher_document_to_declarative(report("2026-01-01", "2026-03-31"))


def test_v2_document_with_date_values_converts_as_with_strings():
    assert yaml_publisher_document_to_declarative_v2(
        document(date(2026, 1, 1), date(2026, 6, 30))
    ) == yaml_publisher_document_to_declarative_v2(document("2026-01-01", "2026-06-30"))


def test_a_datetime_value_raises_a_conversion_error():
    with pytest.raises(ConversionError, match="datetime"):
        yaml_publisher_document_to_declarative_v2(
            document(datetime(2026, 1, 1, 10, 30), "2026-06-30")
        )


def test_a_date_used_as_a_key_raises_a_conversion_error():
    written = document("2026-01-01", "2026-06-30")
    written["content"]["filters"] = {date(2026, 1, 1): {"type": "date_filter"}}

    with pytest.raises(ConversionError, match="key"):
        yaml_publisher_document_to_declarative_v2(written)


PERIOD_ENDS = [
    ("YEAR", "2024", "2025"),
    ("QUARTER", "2024-4", "2025-1"),
    ("MONTH", "2024-11", "2025-11"),
    ("WEEK", "2024-01", "2024-52"),
    ("DAY", "2024-11-01", "2025-11-30"),
    ("HOUR", "2024-11-01 08", "2024-11-01 17"),
    ("MINUTE", "2024-11-01 08:00", "2024-11-01 08:30"),
    ("SECOND", "2024-11-01 08:00:00", "2024-11-01 08:00:59"),
]

ABSOLUTE_ENDS = [
    ("2025-08-01", "2025-08-14"),
    ("2025-08-14 09:00", "2025-08-14 09:30"),
    ("2025-08-14 09:30:00", "2025-08-14 09:30:15"),
]


@pytest.mark.parametrize(("granularity", "start", "end"), PERIOD_ENDS)
def test_a_cloned_period_reads_back_as_text(granularity, start, end):
    stored = {
        "id": "reporting_period",
        "title": "Reporting period",
        "content": {
            "type": "DATE_RANGE",
            "defaultValue": {"granularity": granularity, "from": start, "to": end},
        },
    }

    file = yaml.safe_load(declarative_parameter_to_yaml(stored)["content"])

    assert file["definition"]["defaultValue"] == {"granularity": granularity, "from": start, "to": end}
    assert yaml_parameter_to_declarative(file)["content"] == stored["content"]


@pytest.mark.parametrize(("start", "end"), ABSOLUTE_ENDS)
def test_a_cloned_absolute_visualisation_filter_reads_back_as_text(start, end):
    written = {
        "type": "bar_chart",
        "id": "revenue_chart",
        "title": "Revenue",
        "query": {
            "fields": {"m1": {"using": "metric/revenue"}},
            "filter_by": {"created": {"type": "date_filter", "using": "created", "from": start, "to": end}},
        },
        "metrics": [{"field": "m1"}],
    }
    stored = yaml_visualisation_to_declarative([], written)

    file = yaml.safe_load(declarative_visualisation_to_yaml([], stored)["content"])

    assert file["query"]["filter_by"]["created"] == written["query"]["filter_by"]["created"]
    assert yaml_visualisation_to_declarative([], file) == stored


@pytest.mark.parametrize(("start", "end"), ABSOLUTE_ENDS)
def test_a_cloned_absolute_dashboard_filter_reads_back_as_text(start, end):
    filters = {
        "main_date": {"type": "date_filter", "from": start, "to": end},
        "order_date": {"type": "date_filter", "date": "order_date", "from": start, "to": end},
    }
    stored = yaml_dashboard_to_declarative(
        [],
        {
            "type": "dashboard",
            "id": "d1",
            "sections": [],
            "filters": filters,
        },
    )

    file = yaml.safe_load(
        declarative_dashboard_to_yaml([], stored["dashboard"], [stored["filterContext"]])["content"]
    )

    assert file["filters"] == filters
    assert yaml_dashboard_to_declarative([], file)["filterContext"]["content"] == stored["filterContext"]["content"]
