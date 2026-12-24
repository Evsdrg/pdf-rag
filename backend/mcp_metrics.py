"""Observe real MCP calls, including tool errors; never read arguments or results."""
import time

from fastmcp.server.middleware import Middleware

from . import runtime_metrics


class MCPMetricsMiddleware(Middleware):
    async def on_call_tool(self, context, call_next):
        started = time.perf_counter()
        error = True
        try:
            result = await call_next(context)
            error = bool(result.is_error)
            return result
        finally:
            # Also counts tool exceptions/cancellation; does not catch or modify them.
            runtime_metrics.record(context.message.name, error, (time.perf_counter() - started) * 1000)
