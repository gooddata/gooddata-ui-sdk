# (C) 2026 GoodData Corporation

"""v2 Publisher entities through the WASM converters.

Requires the WASM binary to be built first:
    cd sdk/libs/sdk-code-convertors && npm run build-wasm
"""

import re

import pytest

from gooddata_code_convertors import (
    ConversionError,
    declarative_publisher_document_template_to_yaml_v2,
    declarative_publisher_document_to_yaml_v2,
    declarative_publisher_page_template_to_yaml_v2,
    fill_publisher_ids_v2,
    validate_publisher_entity_v2,
    yaml_publisher_document_template_to_declarative_v2,
    yaml_publisher_document_to_declarative_v2,
    yaml_publisher_page_template_to_declarative_v2,
)
from gooddata_code_convertors.pydantic_models import (
    PublisherDocumentTemplateV2,
    PublisherDocumentV2,
    PublisherPageTemplateV2,
)

REGION_FILTER = {
    "attributeFilter": {
        "displayForm": {"identifier": "region.name", "type": "displayForm"},
        "negativeSelection": True,
        "attributeElements": {"uris": []},
        "localIdentifier": "document_filter_region_name",
        "title": "Region",
        "selectionMode": "multi",
    }
}

DOCUMENT = {
    "id": "northwind-h1-2026",
    "version": "2",
    "title": "Northwind, H1 2026",
    "tags": ["revenue"],
    "period": {"type": "relative", "granularity": "GDC.time.month", "from": -6, "to": -1},
    "content": {
        "defaults": {"takeaway": {"generation": {"instructions": "Write for executives."}}},
        "filters": [
            REGION_FILTER,
            {
                "dateFilter": {
                    "type": "absolute",
                    "granularity": "GDC.time.date",
                    "from": "2026-01-01",
                    "to": "2026-03-31",
                    "dataSet": {"identifier": "ship_date", "type": "dataSet"},
                    "localIdentifier": "document_filter_ship_date",
                }
            },
        ],
        "sections": [
            {
                "id": "revenue",
                "title": "Revenue",
                "pages": [
                    {
                        "id": "content",
                        "layout": {
                            "type": "row",
                            "children": [
                                {
                                    "type": "visualization",
                                    "id": "widget1",
                                    "visualization": {"identifier": "revenue_by_month", "type": "insight"},
                                    "dateDataSet": {"identifier": "order_date", "type": "dataSet"},
                                    "ignoreDocumentFilters": [
                                        {
                                            "type": "attributeFilterReference",
                                            "displayForm": {"identifier": "region.name", "type": "displayForm"},
                                        }
                                    ],
                                },
                                {"type": "text", "id": "summary", "markdown": "no"},
                            ],
                        },
                    },
                    {"id": "appendix", "visible": False, "layout": {"type": "column", "children": []}},
                ],
            }
        ],
    },
}

DOCUMENT_TEMPLATE = {
    "id": "quarterly_review",
    "version": "2",
    "title": "Quarterly review",
    "content": {
        "defaults": {"period": {"type": "relative", "granularity": "GDC.time.quarter", "from": -1, "to": -1}},
        "pages": [{"id": "cover", "layout": {"type": "title", "id": "title", "markdown": "{documentName}"}}],
    },
}

PAGE_TEMPLATE = {
    "id": "two_charts",
    "version": "2",
    "title": "Two charts",
    "content": {
        "kind": "content",
        "pageSize": "widescreen",
        "layout": {
            "type": "row",
            "children": [
                {"type": "visualization", "id": "left", "placeholder": {"hint": "Pick a chart", "required": True}},
                {"type": "visualization", "id": "right", "display": {"dataLabels": {"visible": "auto"}}},
            ],
        },
    },
}


def _ref_v3(identifier, kind):
    return {"identifier": {"id": identifier, "type": kind}}


DOCUMENT_V3 = {
    **DOCUMENT,
    "version": "3",
    "content": {
        **DOCUMENT["content"],
        "filters": [
            {
                "attributeFilter": {
                    **REGION_FILTER["attributeFilter"],
                    "displayForm": _ref_v3("region.name", "label"),
                }
            },
            {
                "dateFilter": {
                    **DOCUMENT["content"]["filters"][1]["dateFilter"],
                    "dataSet": _ref_v3("ship_date", "dataset"),
                }
            },
        ],
        "sections": [
            {
                "id": "revenue",
                "title": "Revenue",
                "pages": [
                    {
                        "id": "content",
                        "layout": {
                            "type": "row",
                            "children": [
                                {
                                    "type": "visualization",
                                    "id": "widget1",
                                    "visualization": _ref_v3("revenue_by_month", "visualizationObject"),
                                    "dateDataSet": _ref_v3("order_date", "dataset"),
                                    "ignoreDocumentFilters": [
                                        {
                                            "type": "attributeFilterReference",
                                            "displayForm": _ref_v3("region.name", "label"),
                                        }
                                    ],
                                },
                                {"type": "text", "id": "summary", "markdown": "no"},
                            ],
                        },
                    },
                    {"id": "appendix", "visible": False, "layout": {"type": "column", "children": []}},
                ],
            }
        ],
    },
}

DOCUMENT_TEMPLATE_V3 = {**DOCUMENT_TEMPLATE, "version": "3"}

PAGE_TEMPLATE_V3 = {**PAGE_TEMPLATE, "version": "3"}

CASES = [
    (DOCUMENT, declarative_publisher_document_to_yaml_v2, PublisherDocumentV2),
    (DOCUMENT_TEMPLATE, declarative_publisher_document_template_to_yaml_v2, PublisherDocumentTemplateV2),
    (PAGE_TEMPLATE, declarative_publisher_page_template_to_yaml_v2, PublisherPageTemplateV2),
]


STORED_AS_VERSION_3 = [
    (DOCUMENT, DOCUMENT_V3, declarative_publisher_document_to_yaml_v2, yaml_publisher_document_to_declarative_v2),
    (
        DOCUMENT_TEMPLATE,
        DOCUMENT_TEMPLATE_V3,
        declarative_publisher_document_template_to_yaml_v2,
        yaml_publisher_document_template_to_declarative_v2,
    ),
    (
        PAGE_TEMPLATE,
        PAGE_TEMPLATE_V3,
        declarative_publisher_page_template_to_yaml_v2,
        yaml_publisher_page_template_to_declarative_v2,
    ),
]


@pytest.mark.parametrize(("stored_v2", "stored_v3", "to_yaml", "to_declarative"), STORED_AS_VERSION_3)
def test_stores_version_2_read_through_yaml_as_version_3(stored_v2, stored_v3, to_yaml, to_declarative):
    assert to_declarative(to_yaml(stored_v2)["json"]) == stored_v3


@pytest.mark.parametrize(("_stored_v2", "stored_v3", "to_yaml", "to_declarative"), STORED_AS_VERSION_3)
def test_round_trips_version_3_through_yaml_unchanged(_stored_v2, stored_v3, to_yaml, to_declarative):
    assert to_declarative(to_yaml(stored_v3)["json"]) == stored_v3


@pytest.mark.parametrize(("stored", "to_yaml", "model"), CASES)
def test_written_yaml_matches_the_schema_models(stored, to_yaml, model):
    model.model_validate(to_yaml(stored)["json"])


def test_written_yaml_states_its_version_and_quotes_what_yaml_1_1_would_retype():
    content = declarative_publisher_document_to_yaml_v2(DOCUMENT)["content"]

    assert 'version: "2"' in content
    assert 'from: "2026-01-01"' in content
    assert 'markdown: "no"' in content


@pytest.mark.parametrize(
    ("stored", "kind"),
    [
        (DOCUMENT, "document"),
        (DOCUMENT_TEMPLATE, "documentTemplate"),
        (PAGE_TEMPLATE, "pageTemplate"),
        (DOCUMENT_V3, "document"),
        (DOCUMENT_TEMPLATE_V3, "documentTemplate"),
        (PAGE_TEMPLATE_V3, "pageTemplate"),
    ],
)
def test_validator_accepts_a_valid_entity(stored, kind):
    assert validate_publisher_entity_v2(stored, kind) == []


def test_validator_reads_the_kind_from_the_type_key_when_none_is_given():
    assert validate_publisher_entity_v2({**PAGE_TEMPLATE, "type": "pageTemplate"}) == []


def test_validator_accepts_a_default_page_template_under_its_reserved_id():
    default_template = {**PAGE_TEMPLATE, "id": "default.cover", "isDefault": True}

    assert validate_publisher_entity_v2(default_template, "pageTemplate") == []


@pytest.mark.parametrize(
    ("stored", "kind"),
    [({**DOCUMENT, "id": "default.x"}, "document"), ({**PAGE_TEMPLATE, "id": "default.x"}, "pageTemplate")],
)
def test_validator_reports_a_default_id_on_anything_but_a_flagged_page_template(stored, kind):
    assert [issue["path"] for issue in validate_publisher_entity_v2(stored, kind)] == ["id"]


def test_validator_reports_a_kind_written_the_way_the_code_names_it():
    assert validate_publisher_entity_v2(PAGE_TEMPLATE, "page_template") == [
        {
            "path": "type",
            "message": 'Unknown kind "page_template"; expected document, documentTemplate or pageTemplate.',
        }
    ]


def test_validator_asks_for_the_kind_for_converted_output_without_one():
    stored = yaml_publisher_page_template_to_declarative_v2(
        declarative_publisher_page_template_to_yaml_v2(PAGE_TEMPLATE)["json"]
    )

    assert validate_publisher_entity_v2(stored) == [
        {
            "path": "type",
            "message": 'The stored shape has no "type" key; pass the kind ("document", '
            '"documentTemplate" or "pageTemplate") to the validator.',
        }
    ]


def test_validator_reports_content_issues_with_their_paths():
    invalid = {**PAGE_TEMPLATE, "content": {"layout": {"type": "spacer"}}}

    assert [issue["path"] for issue in validate_publisher_entity_v2(invalid, "pageTemplate")] == [
        "content.layout.type"
    ]


def with_document_filter(attribute_filter: dict) -> dict:
    return {
        **DOCUMENT,
        "content": {
            **DOCUMENT["content"],
            "filters": [{"attributeFilter": {**REGION_FILTER["attributeFilter"], **attribute_filter}}],
        },
    }


@pytest.mark.parametrize(
    ("changed", "path"),
    [
        ({"displayForm": {"identifier": "region.name"}}, "displayForm.type"),
        ({"attributeElements": {"uris": [], "values": []}}, "attributeElements.uris"),
    ],
)
def test_validator_holds_filters_to_the_backend_grammar(changed, path):
    issues = validate_publisher_entity_v2(with_document_filter(changed), "document")

    assert [issue["path"] for issue in issues] == [f"content.filters[0].attributeFilter.{path}"]


def test_validator_requires_a_local_identifier_on_a_document_filter():
    unnamed = with_document_filter({})
    del unnamed["content"]["filters"][0]["attributeFilter"]["localIdentifier"]

    assert [issue["path"] for issue in validate_publisher_entity_v2(unnamed, "document")] == [
        "content.filters[0].attributeFilter.localIdentifier"
    ]


def test_validator_reports_an_issue_on_the_reference_on_the_id():
    reserved = {**PAGE_TEMPLATE, "id": "default.cover"}

    assert [issue["path"] for issue in validate_publisher_entity_v2(reserved, "pageTemplate")] == ["id"]


def test_rejects_a_yaml_version_it_does_not_know():
    written = {**declarative_publisher_page_template_to_yaml_v2(PAGE_TEMPLATE)["json"], "version": "3"}

    with pytest.raises(ConversionError, match='Expected "2", got "3"'):
        yaml_publisher_page_template_to_declarative_v2(written)


def _with_document_date_filter(granularity):
    written = declarative_publisher_document_to_yaml_v2(DOCUMENT)["json"]
    written["content"]["filters"]["week"] = {
        "type": "date_filter",
        "date": "order_date",
        "granularity": granularity,
        "from": -1,
        "to": -1,
    }
    return written


def test_stores_a_week_document_date_filter_as_the_us_week():
    stored = yaml_publisher_document_to_declarative_v2(_with_document_date_filter("WEEK"))

    [week] = [
        item["dateFilter"]
        for item in stored["content"]["filters"]
        if item.get("dateFilter", {}).get("localIdentifier") == "week"
    ]
    assert week["granularity"] == "GDC.time.week_us"
    assert validate_publisher_entity_v2(stored, "document") == []


def test_rejects_a_document_date_filter_granularity_no_date_filter_has():
    with pytest.raises(
        ConversionError,
        match=re.escape('Granularity "FORTNIGHT" is not supported.')
        + ".*"
        + re.escape(" in: content/filters/week/granularity"),
    ):
        yaml_publisher_document_to_declarative_v2(_with_document_date_filter("FORTNIGHT"))


def test_fills_missing_ids_and_keeps_comments():
    content = """# hand-written
type: page_template
id: two
version: "2"
title: Two
content:
    layout:
        type: row
        children:
            - type: text # no id yet
"""
    filled = fill_publisher_ids_v2(content)

    assert filled["changed"] is True
    assert "# no id yet" in filled["content"]
    assert "id: widget_" in filled["content"]
    assert fill_publisher_ids_v2(filled["content"]) == {"content": filled["content"], "changed": False}
