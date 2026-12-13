"""Synchronize only the external document root."""
from . import ingest


def main() -> None:
    ingest.acquire_lock()
    try:
        ingest.run_external_sync()
    finally:
        ingest.release_lock()


if __name__ == "__main__":
    main()
