"""Launch the bundled Free Claude Code router from its bundled CPython.

PYTHONPATH (set by the app and the packaging script) points at the bundled
free_claude_code source and site-packages; HOME points at the user data folder
so FCC's Path.home()/.fcc never touches the real home directory.
"""

from free_claude_code.cli.entrypoints import serve

if __name__ == "__main__":
    serve()
