"""Rewrites the API test file with clean short lines."""
import pathlib

content = '''\
"""API-level tests for all WLM endpoints.

Exercises the full FastAPI stack using an httpx AsyncClient.
Session store is real in-memory — no mocks — to validate the complete
upload -> generate -> retrieve flow.
"""
import io
import json

import pytest
from httpx import ASGITransport, AsyncClient
from openpyxl import Workbook

from app.main import app

_OCTET = "application/octet-stream"
_JSON_CT = "application/json"
_METRICS_ROWS: list[tuple[str, int]] = [("A", 1000), ("B", 2000), ("C", 3000)]
_DEP_MAP: dict = {"A": ["C"], "B": ["C"]}


def _make_excel(rows: list[tuple[str, int]]) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.append(["API Name", "Total Count"])  # type: ignore[union-attr]
    for name, count in rows:
        ws.append([name, count])  # type: ignore[union-attr]
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf.getvalue()


def _xf(rows: list[tuple[str, int]]) -> dict:
    """Excel upload files dict."""
    return {"file": ("metrics.xlsx", _make_excel(rows), _OCTET)}


def _jf(data: dict) -> dict:
    """JSON upload files dict."""
    return {"file": ("deps.json", json.dumps(data).encode(), _JSON_CT)}


@pytest.fixture()
def transport() -> ASGITransport:
    return ASGITransport(app=app)


@pytest.mark.asyncio
async def test_health(transport: ASGITransport) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        r = await c.get("/api/v1/wlm/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"


@pytest.mark.asyncio
async def test_upload_metrics_returns_session_id(
    transport: ASGITransport,
) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        r = await c.post(
            "/api/v1/wlm/upload/metrics", files=_xf(_METRICS_ROWS)
        )
    assert r.status_code == 200
    assert "session_id" in r.json()


@pytest.mark.asyncio
async def test_upload_metrics_invalid_file_returns_400(
    transport: ASGITransport,
) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        r = await c.post(
            "/api/v1/wlm/upload/metrics",
            files={"file": ("bad.xlsx", b"not an excel file", _OCTET)},
        )
    assert r.status_code == 400


@pytest.mark.asyncio
async def test_upload_dependencies_returns_ok(transport: ASGITransport) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        m = await c.post(
            "/api/v1/wlm/upload/metrics", files=_xf(_METRICS_ROWS)
        )
        sid = m.json()["session_id"]
        r = await c.post(
            f"/api/v1/wlm/upload/dependencies/{sid}", files=_jf(_DEP_MAP)
        )
    assert r.status_code == 200
    assert r.json()["session_id"] == sid


@pytest.mark.asyncio
async def test_upload_dependencies_unknown_session_returns_404(
    transport: ASGITransport,
) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        r = await c.post(
            "/api/v1/wlm/upload/dependencies/nonexistent", files=_jf({})
        )
    assert r.status_code == 404


@pytest.mark.asyncio
async def test_upload_dependencies_invalid_json_returns_400(
    transport: ASGITransport,
) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        m = await c.post(
            "/api/v1/wlm/upload/metrics", files=_xf(_METRICS_ROWS)
        )
        sid = m.json()["session_id"]
        r = await c.post(
            f"/api/v1/wlm/upload/dependencies/{sid}",
            files={"file": ("bad.json", b"not valid json {{{", _JSON_CT)},
        )
    assert r.status_code == 400


async def _full_upload(c: AsyncClient) -> str:
    """Upload both files and return session_id."""
    m = await c.post("/api/v1/wlm/upload/metrics", files=_xf(_METRICS_ROWS))
    sid = m.json()["session_id"]
    await c.post(
        f"/api/v1/wlm/upload/dependencies/{sid}", files=_jf(_DEP_MAP)
    )
    return sid


@pytest.mark.asyncio
async def test_generate_returns_valid_result(transport: ASGITransport) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        sid = await _full_upload(c)
        r = await c.post(f"/api/v1/wlm/generate/{sid}")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "VALID"
    assert body["session_id"] == sid
    assert "summary" in body
    assert "apis" in body


@pytest.mark.asyncio
async def test_generate_result_satisfies_total_invariant(
    transport: ASGITransport,
) -> None:
    """TOTAL = INTERNAL + EXTERNAL for every API (BR-06)."""
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        sid = await _full_upload(c)
        r = await c.post(f"/api/v1/wlm/generate/{sid}")
    for api in r.json()["apis"]:
        assert api["total"] == api["internal"] + api["external"]


@pytest.mark.asyncio
async def test_generate_without_dependencies_returns_422(
    transport: ASGITransport,
) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        m = await c.post(
            "/api/v1/wlm/upload/metrics", files=_xf(_METRICS_ROWS)
        )
        sid = m.json()["session_id"]
        r = await c.post(f"/api/v1/wlm/generate/{sid}")
    assert r.status_code == 422


@pytest.mark.asyncio
async def test_generate_unknown_session_returns_404(
    transport: ASGITransport,
) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        r = await c.post("/api/v1/wlm/generate/no-such-session")
    assert r.status_code == 404


@pytest.mark.asyncio
async def test_generate_unknown_api_in_dependency_returns_400(
    transport: ASGITransport,
) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        m = await c.post(
            "/api/v1/wlm/upload/metrics", files=_xf(_METRICS_ROWS)
        )
        sid = m.json()["session_id"]
        await c.post(
            f"/api/v1/wlm/upload/dependencies/{sid}",
            files=_jf({"A": ["DOES_NOT_EXIST"]}),
        )
        r = await c.post(f"/api/v1/wlm/generate/{sid}")
    assert r.status_code == 400
    body = r.json()
    assert body["status"] == "REJECTED"
    assert body["error_type"] == "UNKNOWN_API_ERROR"


@pytest.mark.asyncio
async def test_generate_workload_overflow_returns_422(
    transport: ASGITransport,
) -> None:
    """candidate_internal > total must return 422 (TDD Section 6.2 Step 4)."""
    overflow_rows: list[tuple[str, int]] = [("Parent", 1000), ("Child", 500)]
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        m = await c.post(
            "/api/v1/wlm/upload/metrics", files=_xf(overflow_rows)
        )
        sid = m.json()["session_id"]
        await c.post(
            f"/api/v1/wlm/upload/dependencies/{sid}",
            files=_jf({"Parent": ["Child"]}),
        )
        r = await c.post(f"/api/v1/wlm/generate/{sid}")
    assert r.status_code == 422
    assert r.json()["status"] == "REJECTED"


@pytest.mark.asyncio
async def test_get_result_after_generate(transport: ASGITransport) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        sid = await _full_upload(c)
        await c.post(f"/api/v1/wlm/generate/{sid}")
        r = await c.get(f"/api/v1/wlm/result/{sid}")
    assert r.status_code == 200
    assert r.json()["status"] == "VALID"


@pytest.mark.asyncio
async def test_get_result_before_generate_returns_422(
    transport: ASGITransport,
) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        m = await c.post(
            "/api/v1/wlm/upload/metrics", files=_xf(_METRICS_ROWS)
        )
        sid = m.json()["session_id"]
        r = await c.get(f"/api/v1/wlm/result/{sid}")
    assert r.status_code == 422


@pytest.mark.asyncio
async def test_excel_download_returns_xlsx(transport: ASGITransport) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        sid = await _full_upload(c)
        await c.post(f"/api/v1/wlm/generate/{sid}")
        r = await c.get(f"/api/v1/wlm/result/{sid}/excel")
    assert r.status_code == 200
    ct = r.headers["content-type"]
    assert ct.startswith(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )
    assert r.content[:4] == b"\\x50\\x4b\\x03\\x04"


@pytest.mark.asyncio
async def test_excel_download_before_generate_returns_422(
    transport: ASGITransport,
) -> None:
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        m = await c.post(
            "/api/v1/wlm/upload/metrics", files=_xf(_METRICS_ROWS)
        )
        sid = m.json()["session_id"]
        r = await c.get(f"/api/v1/wlm/result/{sid}/excel")
    assert r.status_code == 422
'''

# Fix the escaped bytes literal (should be actual bytes, not escaped string)
content = content.replace(
    r'b"\\x50\\x4b\\x03\\x04"',
    'b"\\x50\\x4b\\x03\\x04"'
)

dest = pathlib.Path(__file__).parent.parent / "tests" / "api" / "test_wlm_routes.py"
dest.write_text(content, encoding="utf-8")
print(f"Written: {dest}")
