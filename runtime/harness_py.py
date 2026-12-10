"""QA Forge Python test harness.

Runs pytest-style test files without needing pytest installed:
  * functions named test_* (and methods of classes named Test*)
  * plain `assert` statements with helpful failure messages
  * a built-in `pytest` stand-in: raises, approx, fail, skip, fixture,
    mark.parametrize / mark.skip / mark.skipif (other marks are no-ops)
  * with --pw: pytest-playwright style fixtures `page`, `context`, `browser`,
    `base_url` and `api_request_context`

Prints one line: __QAFORGE_RESULT__{json}
"""
import argparse
import ast
import importlib.util
import inspect
import itertools
import json
import math
import os
import re
import sys
import time
import traceback
import types

MARK = "__QAFORGE_RESULT__"

ap = argparse.ArgumentParser()
ap.add_argument("--dir", required=True)
ap.add_argument("--test", required=True)
ap.add_argument("--pw", action="store_true")
ap.add_argument("--base-url", default=None)
ap.add_argument("--channel", default=None)
ap.add_argument("--variant", default="ok")
ap.add_argument("--headed", action="store_true")
ap.add_argument("--slowmo", type=int, default=250)
ARGS = ap.parse_args()

TEST_DIR = os.path.abspath(ARGS.dir)
TEST_PATH = os.path.join(TEST_DIR, ARGS.test)
sys.path.insert(0, TEST_DIR)
os.chdir(TEST_DIR)

_real_stdout = sys.stdout


def emit(obj):
    _real_stdout.write("\n" + MARK + json.dumps(obj) + "\n")
    _real_stdout.flush()


# --------------------------------------------------------------------- pytest stand-in
class SkipTest(Exception):
    pass


class _ExcInfo:
    def __init__(self):
        self.value = None
        self.type = None

    def __repr__(self):
        return "<ExceptionInfo %r>" % (self.value,)


class _Raises:
    def __init__(self, expected, match=None):
        self.expected = expected
        self.match = match
        self.info = _ExcInfo()

    def __enter__(self):
        return self.info

    def __exit__(self, etype, value, tb):
        names = self.expected.__name__ if isinstance(self.expected, type) else str(self.expected)
        if etype is None:
            raise AssertionError("DID NOT RAISE %s" % names)
        if not issubclass(etype, self.expected):
            return False  # let the unexpected exception propagate
        if self.match is not None and not re.search(self.match, str(value)):
            raise AssertionError("Raised %s(%r) but message did not match %r" % (etype.__name__, str(value), self.match))
        self.info.value = value
        self.info.type = etype
        return True


def raises(expected, *args, match=None, **kwargs):
    if args:  # pytest.raises(Exc, func, *args)
        func, rest = args[0], args[1:]
        with _Raises(expected, match):
            func(*rest, **kwargs)
        return None
    return _Raises(expected, match)


class approx:
    def __init__(self, expected, rel=None, abs=None):
        self.expected = expected
        self.rel = 1e-6 if rel is None else rel
        self.abs = 1e-12 if abs is None else abs

    def _close(self, a, b):
        try:
            return math.isclose(a, b, rel_tol=self.rel, abs_tol=self.abs)
        except TypeError:
            return a == b

    def __eq__(self, other):
        e = self.expected
        if isinstance(e, (list, tuple)):
            return len(e) == len(other) and all(self._close(o, x) for o, x in zip(other, e))
        if isinstance(e, dict):
            return set(e) == set(other) and all(self._close(other[k], e[k]) for k in e)
        return self._close(other, e)

    def __repr__(self):
        return "approx(%r)" % (self.expected,)


def fail(msg=""):
    raise AssertionError(msg)


def skip(reason=""):
    raise SkipTest(reason)


def fixture(fn=None, **kwargs):
    def deco(f):
        f._qaf_fixture = True
        return f
    return deco(fn) if callable(fn) else deco


class _MarkDecorator:
    def __init__(self, name, args=(), kwargs=None):
        self.name, self.args, self.kwargs = name, args, kwargs or {}

    def __call__(self, *args, **kwargs):
        if len(args) == 1 and callable(args[0]) and not kwargs and not self.args:
            fn = args[0]
            marks = getattr(fn, "_qaf_marks", [])
            fn._qaf_marks = marks + [self]
            return fn
        return _MarkDecorator(self.name, args, kwargs)


class _Mark:
    def __getattr__(self, name):
        return _MarkDecorator(name)

    def parametrize(self, argnames, argvalues, ids=None):
        names = [n.strip() for n in argnames.split(",")] if isinstance(argnames, str) else list(argnames)

        def deco(fn):
            params = getattr(fn, "_qaf_params", [])
            fn._qaf_params = params + [(names, list(argvalues))]
            return fn
        return deco

    def skip(self, reason=""):
        if callable(reason):
            reason._qaf_skip = ""
            return reason

        def deco(fn):
            fn._qaf_skip = reason
            return fn
        return deco

    def skipif(self, condition, reason=""):
        def deco(fn):
            if condition:
                fn._qaf_skip = reason
            return fn
        return deco


pytest_shim = types.ModuleType("pytest")
pytest_shim.raises = raises
pytest_shim.approx = approx
pytest_shim.fail = fail
pytest_shim.skip = skip
pytest_shim.fixture = fixture
pytest_shim.mark = _Mark()
sys.modules["pytest"] = pytest_shim


# --------------------------------------------------------------------- assertion messages
def _explain(exc, tb):
    """Make a bare `assert` failure readable: show the line and evaluated values."""
    frame, lineno = None, None
    while tb is not None:
        if os.path.abspath(tb.tb_frame.f_code.co_filename) == TEST_PATH:
            frame, lineno = tb.tb_frame, tb.tb_lineno
        tb = tb.tb_next
    msg = str(exc)
    if frame is None:
        return msg or exc.__class__.__name__
    try:
        with open(TEST_PATH, encoding="utf-8") as f:
            src_line = f.read().splitlines()[lineno - 1].strip()
    except Exception:
        src_line = ""
    parts = []
    if msg:
        parts.append(msg)
    parts.append("line %d: %s" % (lineno, src_line))
    if isinstance(exc, AssertionError) and src_line.startswith("assert "):
        try:
            node = ast.parse(src_line).body[0]
            test = node.test
            if isinstance(test, ast.Compare) and len(test.ops) == 1:
                left = eval(compile(ast.Expression(test.left), "<assert>", "eval"), frame.f_globals, frame.f_locals)
                right = eval(compile(ast.Expression(test.comparators[0]), "<assert>", "eval"), frame.f_globals, frame.f_locals)
                op = ast.unparse(test).replace(ast.unparse(test.left), "", 1).replace(ast.unparse(test.comparators[0]), "", 1).strip()
                parts.append("  left : %r\n  right: %r  (operator: %s)" % (left, right, op))
            elif isinstance(test, ast.Call):
                parts.append("  %s returned a falsy value" % ast.unparse(test))
        except Exception:
            pass
    return "\n".join(parts)


# --------------------------------------------------------------------- collection
def load_module():
    spec = importlib.util.spec_from_file_location("user_tests", TEST_PATH)
    mod = importlib.util.module_from_spec(spec)
    sys.modules["user_tests"] = mod
    spec.loader.exec_module(mod)
    return mod


def expand(name, fn):
    params = getattr(fn, "_qaf_params", None)
    if not params:
        return [(name, fn, {})]
    out = []
    groups = []
    for names, values in reversed(params):
        rows = []
        for v in values:
            vals = v if len(names) > 1 else (v,)
            rows.append(dict(zip(names, vals)))
        groups.append(rows)
    for combo in itertools.product(*groups):
        kwargs = {}
        for d in combo:
            kwargs.update(d)
        label = "-".join(str(v) for v in kwargs.values())
        out.append(("%s[%s]" % (name, label), fn, kwargs))
    return out


def collect(mod):
    items = []
    for name, obj in list(vars(mod).items()):
        if name.startswith("test") and inspect.isfunction(obj) and obj.__module__ == "user_tests":
            items.extend(expand(name, obj))
        elif name.startswith("Test") and inspect.isclass(obj) and obj.__module__ == "user_tests":
            for mname, meth in vars(obj).items():
                if mname.startswith("test") and inspect.isfunction(meth):
                    inst_factory = obj

                    def bound(*a, _cls=inst_factory, _m=mname, **k):
                        inst = _cls()
                        if hasattr(inst, "setup_method"):
                            inst.setup_method(None)
                        try:
                            return getattr(inst, _m)(*a, **k)
                        finally:
                            if hasattr(inst, "teardown_method"):
                                inst.teardown_method(None)
                    bound.__signature__ = inspect.signature(meth).replace(
                        parameters=list(inspect.signature(meth).parameters.values())[1:])
                    for attr in ("_qaf_params", "_qaf_skip"):
                        if hasattr(meth, attr):
                            setattr(bound, attr, getattr(meth, attr))
                    items.extend(expand("%s::%s" % (name, mname), bound))
    return items


# --------------------------------------------------------------------- playwright
class PW:
    def __init__(self):
        self.pw = None
        self.browser = None

    def start(self):
        if self.pw:
            return
        try:
            from playwright.sync_api import sync_playwright, expect
        except ImportError:
            raise RuntimeError("Python Playwright is not installed. Open Settings -> Environment and click "
                               "'Install Python Playwright' (runs: pip install playwright).")
        expect.set_options(timeout=5000)
        self.pw = sync_playwright().start()
        launch = {"headless": not ARGS.headed}
        if ARGS.channel and ARGS.channel != "chromium":
            launch["channel"] = ARGS.channel
        if ARGS.headed:
            launch["slow_mo"] = ARGS.slowmo
        self.browser = self.pw.chromium.launch(**launch)

    def stop(self):
        try:
            if self.browser:
                self.browser.close()
        finally:
            if self.pw:
                self.pw.stop()


PWX = PW()


def builtin_fixture(name, cleanups):
    if not ARGS.pw:
        return None, False
    if name not in ("page", "context", "browser", "base_url", "api_request_context", "playwright"):
        return None, False
    PWX.start()
    headers = {"x-qaforge-variant": ARGS.variant}
    if name == "browser":
        return PWX.browser, True
    if name == "playwright":
        return PWX.pw, True
    if name == "base_url":
        return ARGS.base_url, True
    if name == "api_request_context":
        ctx = PWX.pw.request.new_context(base_url=ARGS.base_url, extra_http_headers=headers)
        cleanups.append(ctx.dispose)
        return ctx, True
    ctx = PWX.browser.new_context(base_url=ARGS.base_url, extra_http_headers=headers)
    ctx.add_cookies([{"name": "qaf_variant", "value": ARGS.variant, "url": ARGS.base_url}])
    ctx.set_default_timeout(5000)
    ctx.set_default_navigation_timeout(10000)
    cleanups.append(ctx.close)
    if name == "context":
        return ctx, True
    return ctx.new_page(), True


def resolve(fn, mod, given, cache, cleanups, depth=0):
    if depth > 10:
        raise RuntimeError("fixture recursion too deep")
    kwargs = {}
    for pname in inspect.signature(fn).parameters:
        if pname in given:
            kwargs[pname] = given[pname]
            continue
        if pname in cache:
            kwargs[pname] = cache[pname]
            continue
        # A test asking for `page` and `context` should get the page of that context.
        if pname == "page" and "context" in cache:
            value = cache["context"].new_page()
            cache[pname] = value
            kwargs[pname] = value
            continue
        value, ok = builtin_fixture(pname, cleanups)
        if not ok:
            fx = getattr(mod, pname, None)
            if not (callable(fx) and getattr(fx, "_qaf_fixture", False)):
                raise RuntimeError("fixture '%s' not found" % pname)
            sub = resolve(fx, mod, {}, cache, cleanups, depth + 1)
            value = fx(**sub)
            if inspect.isgenerator(value):
                gen = value
                value = next(gen)

                def finalize(g=gen):
                    try:
                        next(g)
                    except StopIteration:
                        pass
                cleanups.append(finalize)
        cache[pname] = value
        kwargs[pname] = value
    return kwargs


# --------------------------------------------------------------------- main
def main():
    results = []
    try:
        mod = load_module()
    except SyntaxError as e:
        text = (e.text or "").rstrip()
        emit({"compileErrors": ["%s line %s: %s%s" % (os.path.basename(e.filename or ARGS.test), e.lineno, e.msg,
                                                         ("\n    " + text.strip()) if text else "")], "tests": []})
        return
    except BaseException as e:  # noqa: BLE001 - report import errors to the learner
        tb = traceback.extract_tb(e.__traceback__)
        where = next((f"{os.path.basename(f.filename)} line {f.lineno}" for f in reversed(tb)
                      if os.path.abspath(f.filename).startswith(TEST_DIR)), "")
        emit({"fatal": "%s: %s%s" % (type(e).__name__, e, (" (" + where + ")") if where else ""), "tests": []})
        return

    try:
        for name, fn, given in collect(mod):
            if hasattr(fn, "_qaf_skip"):
                results.append({"name": name, "status": "skip", "message": fn._qaf_skip or "", "ms": 0})
                continue
            started = time.time()
            status, message = "pass", ""
            cleanups = []
            try:
                kwargs = resolve(fn, mod, given, {}, cleanups)
                fn(**kwargs)
            except SkipTest as e:
                status, message = "skip", str(e)
            except AssertionError as e:
                status, message = "fail", _explain(e, e.__traceback__)
            except Exception as e:  # noqa: BLE001
                name_ = type(e).__name__
                text = str(e).split("\nCall log:")[0].strip()
                if name_ == "AssertionError" or "Locator expected" in text or "Page expected" in text or name_ == "TimeoutError" and "expect" in text:
                    status = "fail"
                else:
                    status = "error"
                message = "%s: %s" % (name_, _explain(e, e.__traceback__) if not text else text)
                frame_line = _explain(e, e.__traceback__).split("\n")
                where = [l for l in frame_line if l.startswith("line ")]
                if where and where[0] not in message:
                    message += "\n  at " + where[0]
            finally:
                for c in reversed(cleanups):
                    try:
                        c()
                    except Exception:
                        pass
            results.append({"name": name, "status": status, "message": message,
                            "ms": int((time.time() - started) * 1000)})
    except BaseException as e:  # noqa: BLE001
        emit({"fatal": "%s: %s" % (type(e).__name__, e), "tests": results})
        return
    finally:
        try:
            PWX.stop()
        except Exception:
            pass
    emit({"tests": results})


if __name__ == "__main__":
    main()
