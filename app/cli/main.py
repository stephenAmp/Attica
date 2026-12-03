import argparse

from app.cli.setup import main as setup_main


def main():
    parser = argparse.ArgumentParser(prog="attica")

    commands = parser.add_subparsers(
        dest="command",
        required=True,
    )

    commands.add_parser(
        "setup",
        help="Initialize Attica Community",
    )

    args = parser.parse_args()

    if args.command == "setup":
        setup_main()


if __name__ == "__main__":
    main()