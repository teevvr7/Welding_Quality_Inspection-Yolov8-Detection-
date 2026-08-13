import threading
from typing import List, Dict, Optional, Any
from backend.app.schemas.prediction import InspectionResponse, InspectionHistoryItem, HistoryResponse

class InspectionHistoryRepository:
    _instance: Optional["InspectionHistoryRepository"] = None
    _lock = threading.Lock()

    def __init__(self, max_items: int = 1000):
        self.max_items = max_items
        self._history: List[InspectionResponse] = []
        self._by_id: Dict[str, InspectionResponse] = {}

    @classmethod
    def get_instance(cls) -> "InspectionHistoryRepository":
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = InspectionHistoryRepository()
        return cls._instance

    def add(self, inspection: InspectionResponse) -> None:
        with self._lock:
            # Maintain fixed capacity
            if len(self._history) >= self.max_items:
                removed = self._history.pop(0)
                self._by_id.pop(removed.inspection_id, None)

            self._history.append(inspection)
            self._by_id[inspection.inspection_id] = inspection

    def get_by_id(self, inspection_id: str) -> Optional[InspectionResponse]:
        with self._lock:
            return self._by_id.get(inspection_id)

    def clear(self) -> None:
        with self._lock:
            self._history.clear()
            self._by_id.clear()

    def query(
        self,
        status_filter: Optional[str] = None,
        search_query: Optional[str] = None,
        page: int = 1,
        page_size: int = 20
    ) -> HistoryResponse:
        with self._lock:
            # Reverse chronological (newest first)
            items = list(reversed(self._history))

            # Apply filters
            if status_filter and status_filter.upper() != "ALL":
                items = [item for item in items if item.prediction.overall_status.upper() == status_filter.upper()]

            if search_query:
                q = search_query.lower()
                items = [
                    item for item in items
                    if (item.filename and q in item.filename.lower())
                    or (q in item.inspection_id.lower())
                    or (q in item.prediction.summary.lower())
                ]

            total_filtered = len(items)
            start_idx = (page - 1) * page_size
            end_idx = start_idx + page_size
            page_items = items[start_idx:end_idx]

            history_items = [
                InspectionHistoryItem(
                    inspection_id=item.inspection_id,
                    timestamp=item.timestamp,
                    filename=item.filename,
                    overall_status=item.prediction.overall_status,
                    confidence=item.prediction.confidence,
                    defect_count=item.prediction.defect_count,
                    good_count=item.prediction.good_count,
                    total_detections=item.prediction.total_detections,
                    inference_time_ms=item.inference_time_ms,
                    image_dimensions=item.image_dimensions,
                    thumbnail_base64=item.thumbnail_base64
                )
                for item in page_items
            ]

            stats = self.get_session_stats()

            return HistoryResponse(
                success=True,
                total_count=len(self._history),
                filtered_count=total_filtered,
                page=page,
                page_size=page_size,
                items=history_items,
                session_stats=stats
            )

    def get_session_stats(self) -> Dict[str, Any]:
        with self._lock:
            total = len(self._history)
            if total == 0:
                return {
                    "total_inspections": 0,
                    "good_count": 0,
                    "defect_count": 0,
                    "no_detection_count": 0,
                    "defect_rate_percent": 0.0,
                    "good_rate_percent": 0.0,
                    "avg_confidence_percent": 0.0,
                    "avg_inference_latency_ms": 0.0,
                    "min_latency_ms": 0.0,
                    "max_latency_ms": 0.0,
                    "status_distribution": {"GOOD": 0, "DEFECT": 0, "NO_DETECTION": 0},
                    "confidence_buckets": {"50-60%": 0, "60-70%": 0, "70-80%": 0, "80-90%": 0, "90-100%": 0},
                    "latency_history": []
                }

            good_cnt = sum(1 for item in self._history if item.prediction.overall_status == "GOOD")
            defect_cnt = sum(1 for item in self._history if item.prediction.overall_status == "DEFECT")
            no_det_cnt = sum(1 for item in self._history if item.prediction.overall_status == "NO_DETECTION")
            
            latencies = [item.inference_time_ms for item in self._history]
            confs = [item.prediction.confidence for item in self._history if item.prediction.confidence > 0]

            avg_conf = (sum(confs) / len(confs) * 100.0) if confs else 0.0
            avg_lat = sum(latencies) / len(latencies) if latencies else 0.0
            defect_rate = (defect_cnt / total * 100.0) if total > 0 else 0.0
            good_rate = (good_cnt / total * 100.0) if total > 0 else 0.0

            # Confidence Buckets
            buckets = {"50-60%": 0, "60-70%": 0, "70-80%": 0, "80-90%": 0, "90-100%": 0}
            for c in confs:
                if 0.5 <= c < 0.6:
                    buckets["50-60%"] += 1
                elif 0.6 <= c < 0.7:
                    buckets["60-70%"] += 1
                elif 0.7 <= c < 0.8:
                    buckets["70-80%"] += 1
                elif 0.8 <= c < 0.9:
                    buckets["80-90%"] += 1
                elif c >= 0.9:
                    buckets["90-100%"] += 1

            # Recent latency data points (last 15)
            recent_latencies = [
                {"id": item.inspection_id[:6], "latency_ms": item.inference_time_ms, "status": item.prediction.overall_status}
                for item in self._history[-15:]
            ]

            return {
                "total_inspections": total,
                "good_count": good_cnt,
                "defect_count": defect_cnt,
                "no_detection_count": no_det_cnt,
                "defect_rate_percent": round(defect_rate, 1),
                "good_rate_percent": round(good_rate, 1),
                "avg_confidence_percent": round(avg_conf, 1),
                "avg_inference_latency_ms": round(avg_lat, 1),
                "min_latency_ms": round(min(latencies), 1) if latencies else 0.0,
                "max_latency_ms": round(max(latencies), 1) if latencies else 0.0,
                "status_distribution": {"GOOD": good_cnt, "DEFECT": defect_cnt, "NO_DETECTION": no_det_cnt},
                "confidence_buckets": buckets,
                "latency_history": recent_latencies
            }

inspection_repo = InspectionHistoryRepository.get_instance()
