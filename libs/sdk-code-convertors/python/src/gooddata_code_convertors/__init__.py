# (C) 2026 GoodData Corporation

"""GoodData AAC YAML / Declarative API code converters (WASM-powered).

Provides bidirectional conversion between AAC YAML objects (used by
gdc-analytics-as-code VSCode plugin) and GoodData Declarative API format.

YAML-to-Declarative functions accept parsed YAML dicts (e.g. from yaml.safe_load),
not raw YAML strings. Declarative-to-YAML functions accept Declarative API dicts.
"""

from typing import Literal

from gooddata_code_convertors._types import *  # noqa: F401,F403 — generated TypedDict types
from gooddata_code_convertors._types import __all__ as _types_all

# Not star-imported like _types: pydantic_models has the same class names (Dashboard,
# Metric, ...) and would silently collide with the TypedDict versions above. Exposed as
# a submodule instead — `gooddata_code_convertors.pydantic_models.Dashboard` or
# `from gooddata_code_convertors.pydantic_models import Dashboard`.
from gooddata_code_convertors import pydantic_models
from gooddata_code_convertors._wasm_runtime import ConversionError, call as _call

__all__ = [
    *_types_all,
    "pydantic_models",
    "ConversionError",
    # YAML -> Declarative
    "yaml_dataset_to_declarative",
    "yaml_date_dataset_to_declarative",
    "yaml_metric_to_declarative",
    "yaml_computed_attribute_to_declarative",
    "yaml_visualisation_to_declarative",
    "yaml_dashboard_to_declarative",
    "yaml_parameter_to_declarative",
    "yaml_plugin_to_declarative",
    "yaml_attribute_hierarchy_to_declarative",
    "yaml_publisher_document_to_declarative",
    "yaml_publisher_document_to_declarative_v2",
    "yaml_publisher_document_template_to_declarative_v2",
    "yaml_publisher_page_template_to_declarative_v2",
    # Declarative -> YAML
    "declarative_dataset_to_yaml",
    "declarative_date_instance_to_yaml",
    "declarative_metric_to_yaml",
    "declarative_computed_attribute_to_yaml",
    "declarative_visualisation_to_yaml",
    "declarative_dashboard_to_yaml",
    "declarative_parameter_to_yaml",
    "declarative_plugin_to_yaml",
    "declarative_attribute_hierarchy_to_yaml",
    "declarative_publisher_document_to_yaml",
    "declarative_publisher_document_to_yaml_v2",
    "declarative_publisher_document_template_to_yaml_v2",
    "declarative_publisher_page_template_to_yaml_v2",
    # Validation
    "validate_publisher_entity_v2",
    "fill_publisher_ids_v2",
    # Utilities
    "build_afm_execution",
    # Former names of the publisher document converters
    "yaml_report_document_to_declarative",
    "declarative_report_to_yaml",
]


# YAML -> Declarative


def yaml_dataset_to_declarative(*args) -> dict:
    """Convert a parsed dataset YAML dict to a declarative API dict."""
    return _call("yamlDatasetToDeclarative", *args)


def yaml_date_dataset_to_declarative(*args) -> dict:
    """Convert a parsed date dataset YAML dict to a declarative API dict."""
    return _call("yamlDateDatesetToDeclarative", *args)


def yaml_metric_to_declarative(*args) -> dict:
    """Convert a parsed metric YAML dict to a declarative API dict."""
    return _call("yamlMetricToDeclarative", *args)


def yaml_computed_attribute_to_declarative(*args) -> dict:
    """Convert a parsed computed attribute YAML dict to a declarative API dict."""
    return _call("yamlComputedAttributeToDeclarative", *args)


def yaml_visualisation_to_declarative(*args) -> dict:
    """Convert a parsed visualisation YAML dict to a declarative API dict."""
    return _call("yamlVisualisationToDeclarative", *args)


def yaml_dashboard_to_declarative(*args) -> dict:
    """Convert a parsed dashboard YAML dict to a declarative API dict."""
    return _call("yamlDashboardToDeclarative", *args)


def yaml_parameter_to_declarative(*args) -> dict:
    """Convert a parsed parameter YAML dict to a declarative API dict."""
    return _call("yamlParameterToDeclarative", *args)


def yaml_plugin_to_declarative(*args) -> dict:
    """Convert a parsed plugin YAML dict to a declarative API dict."""
    return _call("yamlPluginToDeclarative", *args)


def yaml_attribute_hierarchy_to_declarative(*args) -> dict:
    """Convert a parsed attribute hierarchy YAML dict to a declarative API dict."""
    return _call("yamlAttributeHierarchyToDeclarative", *args)


def yaml_publisher_document_to_declarative(*args) -> dict:
    """Convert a parsed publisher document YAML dict to a declarative API dict."""
    return _call("yamlPublisherDocumentToDeclarative", *args)


def yaml_publisher_document_to_declarative_v2(document: dict) -> dict:
    """Convert a parsed v2 publisher document YAML dict to the document dict stored as version 3."""
    return _call("yamlPublisherDocumentToDeclarativeV2", document)


def yaml_publisher_document_template_to_declarative_v2(template: dict) -> dict:
    """Convert a parsed v2 publisher document template YAML dict to the template dict stored as version 3."""
    return _call("yamlPublisherDocumentTemplateToDeclarativeV2", template)


def yaml_publisher_page_template_to_declarative_v2(template: dict) -> dict:
    """Convert a parsed v2 publisher page template YAML dict to the page template dict stored as version 3."""
    return _call("yamlPublisherPageTemplateToDeclarativeV2", template)


# Declarative -> YAML


def declarative_dataset_to_yaml(*args) -> dict:
    """Convert a declarative dataset dict to YAML format."""
    return _call("declarativeDatasetToYaml", *args)


def declarative_date_instance_to_yaml(*args) -> dict:
    """Convert a declarative date instance dict to YAML format."""
    return _call("declarativeDateInstanceToYaml", *args)


def declarative_metric_to_yaml(*args) -> dict:
    """Convert a declarative metric dict to YAML format."""
    return _call("declarativeMetricToYaml", *args)


def declarative_computed_attribute_to_yaml(*args) -> dict:
    """Convert a declarative computed attribute dict to YAML format."""
    return _call("declarativeComputedAttributeToYaml", *args)


def declarative_visualisation_to_yaml(*args) -> dict:
    """Convert a declarative visualisation dict to YAML format."""
    return _call("declarativeVisualisationToYaml", *args)


def declarative_dashboard_to_yaml(*args) -> dict:
    """Convert a declarative dashboard dict to YAML format."""
    return _call("declarativeDashboardToYaml", *args)


def declarative_parameter_to_yaml(*args) -> dict:
    """Convert a declarative parameter dict to YAML format."""
    return _call("declarativeParameterToYaml", *args)


def declarative_plugin_to_yaml(*args) -> dict:
    """Convert a declarative plugin dict to YAML format."""
    return _call("declarativePluginToYaml", *args)


def declarative_attribute_hierarchy_to_yaml(*args) -> dict:
    """Convert a declarative attribute hierarchy dict to YAML format."""
    return _call("declarativeAttributeHierarchyToYaml", *args)


def declarative_publisher_document_to_yaml(*args) -> dict:
    """Convert a declarative publisher document dict to YAML format."""
    return _call("declarativePublisherDocumentToYaml", *args)


def declarative_publisher_document_to_yaml_v2(document: dict) -> dict:
    """Convert a publisher document dict stored as version 2 or 3 to YAML.

    Returns {"content": <YAML text>, "json": <YAML dict>}.
    """
    return _call("declarativePublisherDocumentToYamlV2", document)


def declarative_publisher_document_template_to_yaml_v2(template: dict) -> dict:
    """Convert a publisher document template dict stored as version 2 or 3 to YAML.

    Returns {"content": ..., "json": ...}.
    """
    return _call("declarativePublisherDocumentTemplateToYamlV2", template)


def declarative_publisher_page_template_to_yaml_v2(template: dict) -> dict:
    """Convert a publisher page template dict stored as version 2 or 3 to YAML.

    Returns {"content": ..., "json": ...}.
    """
    return _call("declarativePublisherPageTemplateToYamlV2", template)


yaml_report_document_to_declarative = yaml_publisher_document_to_declarative
declarative_report_to_yaml = declarative_publisher_document_to_yaml


# Validation


def validate_publisher_entity_v2(
    entity: dict,
    kind: Literal["document", "documentTemplate", "pageTemplate"] | None = None,
) -> list[dict]:
    """Validate a publisher document, document template or page template dict stored as version 2 or 3.

    The stored shape has no "type" key, so pass the kind; without it, the kind is read from the
    entity's own "type" key.

    Returns the issues as [{"path": ..., "message": ...}]; an empty list means the entity is valid.
    """
    if kind is None:
        return _call("validateDeclarativePublisherEntityV2", entity)
    return _call("validateDeclarativePublisherEntityV2", entity, kind)


def fill_publisher_ids_v2(content: str) -> dict:
    """Add the section, page and widget ids a v2 publisher entity's YAML text leaves out.

    Returns {"content": <YAML text>, "changed": <bool>}; comments and formatting survive.
    """
    return _call("fillPublisherIdsV2", content)


# Utilities


def build_afm_execution(*args) -> dict:
    """Build an AFM execution request."""
    return _call("buildAfmExecution", *args)
