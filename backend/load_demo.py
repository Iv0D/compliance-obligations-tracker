import argparse
import json
from pathlib import Path
from urllib.request import Request, urlopen


def main() -> None:
    parser = argparse.ArgumentParser(description="Load the fictional demo obligations.")
    parser.add_argument("--api-url", default="http://localhost:8000")
    args = parser.parse_args()

    samples = json.loads(
        Path(__file__).with_name("demo-obligations.json").read_text(encoding="utf-8")
    )
    for sample in samples:
        request = Request(
            f"{args.api_url.rstrip('/')}/obligations",
            data=json.dumps(sample).encode("utf-8"),
            headers={"Content-Type": "application/json"},
        )
        with urlopen(request, timeout=10) as response:
            created = json.load(response)
        print(f"{created['id']}  {created['title']}")


if __name__ == "__main__":
    main()
