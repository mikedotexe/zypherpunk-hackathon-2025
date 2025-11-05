#!/usr/bin/env python3
"""
Simple HTTP server with Cross-Origin Isolation headers for local testing.
Serves the project root with COOP/COEP headers required for SharedArrayBuffer.
"""

import http.server
import socketserver
import os
from pathlib import Path

PORT = 8081

class COIHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    """HTTP request handler with Cross-Origin Isolation headers."""

    def end_headers(self):
        # Add Cross-Origin Isolation headers
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        self.send_header('Cross-Origin-Embedder-Policy', 'require-corp')
        # Add CORS headers for local development
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        super().end_headers()

    def log_message(self, format, *args):
        # Custom log format
        print(f"[COI Server] {self.address_string()} - {format % args}")


if __name__ == '__main__':
    # Change to project root
    os.chdir(Path(__file__).parent)

    with socketserver.TCPServer(("", PORT), COIHTTPRequestHandler) as httpd:
        print(f"✓ COI Server running at http://localhost:{PORT}")
        print(f"✓ Headers enabled: COOP=same-origin, COEP=require-corp")
        print(f"✓ Test URL: http://localhost:{PORT}/examples/cdn/index.html")
        print(f"\nPress Ctrl+C to stop...")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n\n✓ Server stopped")
