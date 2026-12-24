"""Which address a request really came from.

Production runs on Azure App Service with nothing else in front. Its front end
sets Client-Ip ("address:port") on every request and overwrites any value the
sender put there:
https://github.com/Azure/app-service-linux-docs/blob/master/Things_You_Should_Know/headers.md

X-Forwarded-For and similar headers carry no such guarantee, so they are not
read. Off App Service nothing overwrites Client-Ip, so only the socket address
counts. If a proxy or CDN is ever put in front of the API, revisit this file:
Client-Ip would then be the proxy's address.
"""

import ipaddress
import os
import re

_WITH_PORT = re.compile(r"\[([^\]]+)\]:\d+|([^:]+):\d+")


def _parse(value: str) -> str:
    value = value.strip()
    match = _WITH_PORT.fullmatch(value)
    if match:
        value = match.group(1) or match.group(2)
    try:
        return str(ipaddress.ip_address(value))
    except ValueError:
        return ""


def client_address(environ) -> str:
    # App Service defines WEBSITE_SITE_NAME in every app it runs.
    if os.environ.get("WEBSITE_SITE_NAME"):
        address = _parse(environ.get("HTTP_CLIENT_IP", ""))
        if address:
            return address
    return environ.get("REMOTE_ADDR") or "unknown"


def rate_limit_key(environ) -> str:
    """The client address, with an IPv6 address reduced to its /64 network."""
    address = client_address(environ)
    try:
        if ipaddress.ip_address(address).version == 6:
            return str(ipaddress.ip_network(f"{address}/64", strict=False))
    except ValueError:
        pass
    return address
