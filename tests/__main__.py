"""Selective local test runner. The complete suite still uses unittest discovery."""
import argparse
import sys
import unittest
from pathlib import Path

DOMAINS = ("documents", "storage", "retrieval", "books", "providers", "runtime", "evaluation")
ROOT = Path(__file__).resolve().parent.parent


def _cases(suite):
    for item in suite:
        if isinstance(item, unittest.TestSuite):
            yield from _cases(item)
        else:
            yield item


def _integration(case):
    method = getattr(case, case._testMethodName)
    return bool(getattr(case, "__pdfrag_integration__", False)
                or getattr(method, "__pdfrag_integration__", False))


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--suite", choices=("quick", "integration", "full"), default="full")
    parser.add_argument("--domain", choices=DOMAINS, action="append",
                        help="Only the selected domain(s); repeat to combine.")
    parser.add_argument("--list", action="store_true", help="Print selected test IDs without running.")
    parser.add_argument("-v", "--verbose", action="store_true")
    parser.add_argument("--failfast", action="store_true")
    args = parser.parse_args(argv)
    loader = unittest.TestLoader()
    discovered = list(_cases(loader.discover(str(ROOT / "tests"), top_level_dir=str(ROOT))))
    if loader.errors:
        print("\n".join(loader.errors), file=sys.stderr)
        return 2
    selection = []
    for case in discovered:
        if args.domain and case.id().split(".")[1] not in args.domain:
            continue
        if args.suite == "quick" and _integration(case):
            continue
        if args.suite == "integration" and not _integration(case):
            continue
        selection.append(case)
    if not selection:
        parser.error("No tests selected")
    if args.list:
        for case in selection:
            print(case.id())
        print(f"{len(selection)} tests selected ({args.suite})", file=sys.stderr)
        return 0
    print(f"{len(selection)} tests selected ({args.suite})", file=sys.stderr)
    return 0 if unittest.TextTestRunner(
        verbosity=2 if args.verbose else 1, failfast=args.failfast
    ).run(unittest.TestSuite(selection)).wasSuccessful() else 1


if __name__ == "__main__":
    sys.exit(main())
