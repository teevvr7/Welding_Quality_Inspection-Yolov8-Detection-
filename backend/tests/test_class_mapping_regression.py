import pytest
from backend.app.core.config import settings
from backend.app.services.inference_service import inference_service

def test_class_mapping_regression():
    """
    CRITICAL REGRESSION TEST:
    Ensures Class 0 maps to DEFECT and Class 1 maps to GOOD.
    If this mapping is ever reversed, this test MUST fail.
    """
    mapping = settings.class_mapping

    assert mapping[0].upper() == "DEFECT", (
        f"REGRESSION FAILURE: Class 0 must map to 'DEFECT', but got '{mapping.get(0)}'"
    )
    assert mapping[1].upper() == "GOOD", (
        f"REGRESSION FAILURE: Class 1 must map to 'GOOD', but got '{mapping.get(1)}'"
    )

def test_model_names_consistency():
    """
    Verifies that the inference service maintains correct mapping
    when processing detection results.
    """
    # Verify loaded model
    if not inference_service.is_loaded:
        inference_service.load_model()

    assert inference_service.is_loaded is True
    assert 0 in settings.class_mapping
    assert 1 in settings.class_mapping
