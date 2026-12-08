# (C) 2026 GoodData Corporation

"""Low-level WASM runtime for code convertors via wasmtime."""

import atexit
import json
import os
import tempfile
import threading
from datetime import date, datetime
from pathlib import Path
from typing import Any

from wasmtime import Config, Engine, Linker, Module, Store, WasiConfig, WasmtimeError

def _find_wasm_binary() -> Path:
    """Locate the WASM binary: packaged in wheel, or via env override for development."""
    # 1. Packaged location (inside the wheel)
    packaged = Path(__file__).parent / "_data" / "convertors.wasm"
    if packaged.exists():
        return packaged
    # 2. Environment override for development/testing
    env_path = os.environ.get("GOODDATA_CONVERTORS_WASM")
    if env_path:
        p = Path(env_path)
        if p.exists():
            return p
    # 3. Not found
    return packaged  # will fail with clear error in _ensure_loaded()


_WASM_PATH = _find_wasm_binary()

# Cache Engine, Module and Linker (expensive to create, thread-safe, immutable).
# A fresh Store is created per call (cheap, holds per-call state).
# The three objects are cached as one tuple, built under a lock: a Store, Module
# and Linker from different Engines make wasmtime panic and abort the process.
_runtime: tuple[Engine, Module, Linker] | None = None
_runtime_lock = threading.Lock()


def _reset_lock_after_fork() -> None:
    # A fork copies the lock as it is. If another thread was loading the runtime,
    # the child would get a lock nobody ever releases.
    global _runtime_lock
    _runtime_lock = threading.Lock()


if hasattr(os, "register_at_fork"):
    os.register_at_fork(after_in_child=_reset_lock_after_fork)


def _ensure_loaded() -> tuple[Engine, Module, Linker]:
    global _runtime
    with _runtime_lock:
        if _runtime is None:
            if not _WASM_PATH.exists():
                raise FileNotFoundError(
                    f"WASM binary not found at {_WASM_PATH}. "
                    "Build it with: cd sdk/libs/sdk-code-convertors && npm run build-wasm"
                )
            config = Config()
            try:
                # Compiling the module takes ~250 ms; wasmtime's own on-disk cache
                # makes that a one-off per machine instead of a cost per process.
                config.cache = True
            except WasmtimeError:
                pass  # no usable cache location (e.g. no home dir): compile every time
            engine = Engine(config)
            module = Module.from_file(engine, str(_WASM_PATH))
            linker = Linker(engine)
            linker.define_wasi()
            _runtime = (engine, module, linker)
        return _runtime


def _cleanup() -> None:
    """Release WASM resources before interpreter shutdown to avoid tokio runtime panic."""
    global _runtime
    with _runtime_lock:
        _runtime = None


atexit.register(_cleanup)


class ConversionError(Exception):
    """Raised when a converter returns an error, or an argument cannot be encoded."""

    def __init__(self, message: str, stack: str | None = None):
        self.stack = stack
        super().__init__(message)


def _encode_yaml_value(value: Any) -> str:
    """Encode a date yaml.safe_load made of an unquoted value; refuse anything else."""
    # A datetime is a date too, and its isoformat() differs from what the YAML says.
    if isinstance(value, datetime):
        raise ConversionError(
            f"Cannot convert the datetime value {value!r}. "
            "Quote it in the YAML so it is read as a string."
        )
    if isinstance(value, date):
        return value.isoformat()
    raise ConversionError(
        f"JSON cannot carry a {type(value).__name__} value: {value!r}."
    )


def call(function_name: str, *args: Any) -> Any:
    """Execute a converter function via the WASM JSON-RPC protocol.

    Args:
        function_name: The converter function name (e.g. "yamlMetricToDeclarative").
        *args: Arguments to pass to the converter function.

    Returns:
        The result value from the converter.

    Raises:
        ConversionError: If the converter returns an error, or an argument holds a
            value JSON cannot carry, such as a datetime. A date is passed as its
            YYYY-MM-DD text.
    """
    return _unwrap(_run(_encode_payload({"function": function_name, "args": list(args)})))


def call_batch(calls: list[tuple[str, list[Any]]]) -> list[Any]:
    """Execute several converter functions in one WASM run.

    Starting the JS runtime costs far more than a conversion (~9 ms against well
    under 1 ms), so a batch of N calls costs about as much as a single call.

    Args:
        calls: (function name, argument list) pairs. A name is the converter's name in
            the TypeScript package, e.g. "buildAfmExecution"; these names are part of
            the package's API.

    Returns:
        One entry per call, in order: the call's result, or the ConversionError it
        raised. A failing call does not stop the others.

    Raises:
        ConversionError: If a function name is unknown, as call() raises it, or an
            argument holds a value JSON cannot carry.
    """
    if not calls:
        return []
    payload = _encode_payload(
        {"calls": [{"function": name, "args": list(args)} for name, args in calls]}
    )
    responses = _run(payload)["results"]
    # An unknown name is the caller's mistake, not a failed conversion: raise it, as call() does.
    for response in responses:
        if "available" in response:
            _unwrap(response)
    results: list[Any] = []
    for response in responses:
        try:
            results.append(_unwrap(response))
        except ConversionError as error:
            results.append(error)
    return results


def _encode_payload(payload: Any) -> str:
    try:
        return json.dumps(payload, default=_encode_yaml_value)
    except TypeError as error:
        raise ConversionError(f"Cannot convert the input: {error}.") from error


def _unwrap(response: dict) -> Any:
    if "error" in response:
        raise ConversionError(response["error"], response.get("stack"))
    return response["result"]


def _run(payload: str) -> Any:
    """Run the WASM module once on a JSON payload and return its parsed JSON output."""
    engine, module, linker = _ensure_loaded()

    output = bytearray()
    # Use delete=False so WASI can open the file by path (Windows locks
    # NamedTemporaryFile with delete=True, blocking other handles).
    stdin_path = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as stdin_tmp:
            stdin_path = stdin_tmp.name
            stdin_tmp.write(payload)

        store = Store(engine)
        wasi = WasiConfig()
        wasi.stdin_file = stdin_path
        # Collect stdout in memory instead of a second temp file.
        wasi.stdout_custom = output.extend
        wasi.inherit_stderr()
        store.set_wasi(wasi)

        instance = linker.instantiate(store, module)
        start = instance.exports(store)["_start"]
        start(store)
    finally:
        if stdin_path:
            try:
                os.unlink(stdin_path)
            except OSError:
                pass

    return json.loads(output.decode("utf-8"))
