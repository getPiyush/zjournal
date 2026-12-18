"""Starts the generator server: `python -m article_generator.server [--host] [--port N]`."""

import argparse
import os

import uvicorn

from .app import create_app
from .auth import auth_options_from_env


def main() -> None:
    parser = argparse.ArgumentParser(prog="article-generator-server")
    parser.add_argument("--host", action="store_true", help="Bind 0.0.0.0 instead of localhost.")
    parser.add_argument(
        "--port",
        type=int,
        default=int(os.environ.get("ZJOURNAL_GENERATOR_PORT", "4500")),
        help="Port to listen on (default: $ZJOURNAL_GENERATOR_PORT or 4500).",
    )
    args = parser.parse_args()

    app = create_app(auth_options=auth_options_from_env())
    uvicorn.run(app, host="0.0.0.0" if args.host else "localhost", port=args.port)


if __name__ == "__main__":
    main()
